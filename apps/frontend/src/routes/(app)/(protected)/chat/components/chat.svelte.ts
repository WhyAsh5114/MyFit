import { Chat } from '@ai-sdk/svelte';
import { getLocalTimeZone, now, today } from '@internationalized/date';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import { createContext } from 'svelte';

import { PUBLIC_API_URL } from '$app/env/public';
import type { AppTool, MyUIMessage, MyUITools } from '@myfit/api';
import { useSaveChat } from '#lib/features/assistant/chat/mutations/save.js';
import {
	messagesToRetry,
	messageVersion,
	storedParts
} from '#lib/features/assistant/chat/model.js';
import { requestChatTitle } from '#lib/features/assistant/chat/request-title.js';
import { answerToolCall, isAppToolCall } from '#lib/features/assistant/tools/app-tools.js';
import { onAccountChange } from '#lib/services/account/account-session.svelte.js';

/** A call to one of the tools the app answers. */
type AppToolCall<K extends AppTool> = {
	toolName: K;
	toolCallId: string;
	input: MyUITools[K]['input'];
};

/**
 * One open conversation: the AI SDK chat and the saving of its messages. Messages are saved after
 * a send, after each tool answer, and when a response finishes, so a conversation keeps saving when
 * the user leaves the page while it streams.
 */
export class ChatSession {
	readonly chat: Chat<MyUIMessage>;
	/** The stored JSON of each saved message, so a save writes only what changed. */
	readonly #saved: Map<string, string>;
	readonly #save = useSaveChat();
	#saving: Promise<unknown> = Promise.resolve();
	/** Every version of a message this session has held, so one from another device stands out. */
	readonly #known: Set<string>;
	/** Whether the page has loaded this chat from the database, so finding it gone means it was deleted. */
	#wasStored: boolean;
	/** Set once the chat is deleted or its account left, so nothing saves it again. */
	#discarded = false;

	constructor(
		readonly id: string,
		readonly userId: string,
		/** The saved messages, or `null` for a chat that isn't saved yet. */
		stored: MyUIMessage[] | null,
		/** The user's meal names, sent with each request so the model can pick one. */
		getMeals: () => string[]
	) {
		const messages = stored ?? [];
		this.#wasStored = stored !== null;
		// Bookkeeping for saves, never rendered, so it needn't be reactive.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		this.#known = new Set(messages.map(messageVersion));
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		this.#saved = new Map(
			messages.map((message) => [message.id, JSON.stringify(storedParts(message))])
		);
		this.chat = new Chat<MyUIMessage>({
			id,
			messages: structuredClone(messages),
			transport: new DefaultChatTransport({
				api: `${PUBLIC_API_URL}/api/chat`,
				credentials: 'include',
				// The server's date can be a different day from the user's, so the app says which it is,
				// with the local time and the meals, so a food entry lands in the right meal.
				prepareSendMessagesRequest: ({ id, messages, trigger, messageId }) => {
					const time = now(getLocalTimeZone());
					return {
						body: {
							id,
							messages,
							trigger,
							messageId,
							today: today(getLocalTimeZone()).toString(),
							time: `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`,
							meals: getMeals()
						}
					};
				}
			}),
			sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
			// Entries live on this device, so the app reads them for the model. Not awaited: the SDK
			// sends the follow-up once the answer is added.
			onToolCall: ({ toolCall }) => {
				if (!toolCall.dynamic && isAppToolCall(toolCall)) void this.#answerFromDevice(toolCall);
			},
			onFinish: () => this.persist()
		});
	}

	/**
	 * Sends a typed message and saves it right away, before the answer arrives. A new chat is also
	 * named from its first message, which doesn't hold up the answer.
	 */
	send(message: Parameters<Chat<MyUIMessage>['sendMessage']>[0]) {
		const isFirst = this.chat.messages.length === 0;
		const sent = this.chat.sendMessage(message);
		this.persist();
		if (isFirst) void this.#requestTitle();
		return sent;
	}

	/** Asks for the reply again after it failed, without forgetting what the user already confirmed. */
	retry() {
		this.chat.messages = messagesToRetry(this.chat.messages);
		return this.chat.sendMessage();
	}

	/** Answers a tool call the app or the user resolves, then saves the answer. */
	async answer<K extends AppTool>(answer: {
		tool: K;
		toolCallId: string;
		output: MyUITools[K]['output'];
	}) {
		await this.chat.addToolOutput(answer);
		this.persist();
	}

	/** Answers several calls to one tool, then saves the answers together. */
	async answerAll<K extends AppTool>(
		tool: K,
		answers: { toolCallId: string; output: MyUITools[K]['output'] }[]
	) {
		for (const answer of answers) await this.chat.addToolOutput({ tool, ...answer });
		this.persist();
	}

	/**
	 * Writes what the user confirmed on a card, then tells the model how it went. A failed write leaves
	 * the card open for another try; the mutation already showed a toast.
	 */
	async confirm<K extends AppTool, Written>(change: {
		tool: K;
		toolCallId: string;
		write: () => Promise<Written>;
		output: (written: Written) => MyUITools[K]['output'];
	}) {
		const { tool, toolCallId, write, output } = change;
		await this.confirmAll({
			tool,
			write,
			answers: (written) => [{ toolCallId, output: output(written) }]
		});
	}

	/** `confirm` for a card that answers several calls to one tool with one write. */
	async confirmAll<K extends AppTool, Written>(change: {
		tool: K;
		write: () => Promise<Written>;
		answers: (written: Written) => { toolCallId: string; output: MyUITools[K]['output'] }[];
	}) {
		let written;
		try {
			written = await change.write();
		} catch {
			return;
		}
		await this.answerAll(change.tool, change.answers(written));
	}

	/**
	 * Queues a save of the conversation as it is now, with a generated `title` when one arrived.
	 * Saves run one at a time, in order.
	 */
	persist(title?: string) {
		if (this.#discarded) return;
		// The snapshot's inferred type is too deep for TypeScript; it is the same messages, unproxied.
		const messages = $state.snapshot(this.chat.messages) as MyUIMessage[];
		if (messages.length === 0) return;
		for (const message of messages) this.#known.add(messageVersion(message));
		this.#saving = this.#saving
			.then(async () => {
				if (this.#discarded) return;
				await this.#save.mutateAsync({
					userId: this.userId,
					chatId: this.id,
					messages,
					saved: this.#saved,
					title
				});
			})
			// The mutation already showed a toast. The next save retries what this one missed.
			.catch(() => {});
	}

	/**
	 * Whether another device changed the saved chat: it added a message, answered a card or deleted the
	 * chat. An older version of this session's own messages, from a load that a save overtook, doesn't
	 * count. Not while a response is in progress, which would be lost; a derived caller runs again once
	 * it finishes.
	 */
	isOutdated(stored: MyUIMessage[] | null) {
		const changed = stored
			? stored.some((message) => !this.#known.has(messageVersion(message)))
			: this.#wasStored;
		if (stored) this.#wasStored = true;
		return changed && !this.#isResponding();
	}

	/** Stops a response in progress without saving anything again. */
	discard() {
		this.#discarded = true;
		if (this.#isResponding()) this.chat.stop();
	}

	/** Stops a response in progress and saves what arrived. */
	close() {
		if (this.#isResponding()) this.chat.stop();
		this.persist();
	}

	#isResponding() {
		return this.chat.status === 'submitted' || this.chat.status === 'streaming';
	}

	/** Asks the server for a title and saves it. A chat without one keeps the start of its message. */
	async #requestTitle() {
		const text = this.chat.messages
			.find((message) => message.role === 'user')
			?.parts.flatMap((part) => (part.type === 'text' ? [part.text] : []))
			.join('\n')
			.trim();
		if (!text) return;
		try {
			const title = await requestChatTitle(text);
			if (title) this.persist(title);
		} catch (error) {
			console.warn('Could not name the chat', error);
		}
	}

	/** Answers a call the app can answer by itself, and leaves the others to their cards. */
	async #answerFromDevice<K extends AppTool>({ toolName, toolCallId, input }: AppToolCall<K>) {
		try {
			const output = await answerToolCall(this.userId, toolName, input);
			if (output !== null) await this.answer({ tool: toolName, toolCallId, output });
		} catch (error) {
			console.error(`Could not answer ${toolName}`, error);
			await this.chat.addToolOutput({
				tool: toolName,
				toolCallId,
				state: 'output-error',
				errorText: error instanceof Error ? error.message : 'The app could not do this.'
			});
			this.persist();
		}
	}
}

/**
 * The open conversation. A plain variable, not state: it is read while deriving the page's session,
 * which must not write state.
 */
let current: ChatSession | null = null;

/**
 * The session for a chat, reusing the open one so a conversation in progress survives leaving the
 * page and coming back. Opening another chat stops the previous one's response and saves it. A chat
 * that another device changed is opened again from `stored`; saving the old messages over the new
 * ones would fail.
 */
export function openChat(
	id: string,
	userId: string,
	stored: MyUIMessage[] | null,
	getMeals: () => string[]
): ChatSession {
	if (current?.id === id && current.userId === userId && !current.isOutdated(stored))
		return current;
	const previous = current;
	// Stopping writes the previous chat's state, so it waits until the page has finished deriving.
	if (previous) queueMicrotask(() => previous.close());
	current = new ChatSession(id, userId, stored, getMeals);
	return current;
}

/** The chat that was open last, so the Chat tab returns to it. */
export const lastChatId = () => current?.id;

/** Drops a deleted chat's session, so the Chat tab doesn't return to it. */
export function forgetChat(id: string) {
	if (current?.id !== id) return;
	current.discard();
	current = null;
}

// The conversation holds the diary's content, so another account must not see it. The page isn't
// reloaded on a logout or a switch.
onAccountChange(() => {
	current?.discard();
	current = null;
});

type ChatPageContext = {
	readonly session: ChatSession;
	/** The user's active meals, for the meal picker on a food entry card. */
	readonly meals: { id: string; name: string }[];
};

export const [getChatPageContext, setChatPageContext] = createContext<ChatPageContext>();
