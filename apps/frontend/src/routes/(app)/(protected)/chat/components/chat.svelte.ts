import { Chat } from '@ai-sdk/svelte';
import { getLocalTimeZone, now, today } from '@internationalized/date';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import { createContext } from 'svelte';

import { PUBLIC_API_URL } from '$app/env/public';
import type { MyUIMessage, MyUITools } from '@myfit/api';
import { useSaveChat } from '#lib/features/assistant/chat/mutations/save.js';
import { messagesToRetry, storedParts } from '#lib/features/assistant/chat/model.js';
import { requestChatTitle } from '#lib/features/assistant/chat/request-title.js';
import { onAccountChange } from '#lib/services/account/account-session.svelte.js';
import { findActivitiesToDelete } from '#lib/features/assistant/tools/activity-entry/delete.js';
import { readActivityEntries } from '#lib/features/assistant/tools/activity-entry/read.js';
import { findEntriesToDelete } from '#lib/features/assistant/tools/food-entry/delete.js';
import { readFoodEntries } from '#lib/features/assistant/tools/food-entry/read.js';
import { readRecipes } from '#lib/features/assistant/tools/recipe/read.js';
import { findRecipeToLog } from '#lib/features/assistant/tools/recipe/log.js';
import { findRecipesToDelete } from '#lib/features/assistant/tools/recipe/delete.js';

/** The tools the app answers; the server answers the rest. */
type AppTool =
	| 'requireClarification'
	| 'createFoodEntry'
	| 'readFoodEntries'
	| 'deleteFoodEntries'
	| 'updateFoodEntries'
	| 'createActivityEntry'
	| 'readActivityEntries'
	| 'deleteActivityEntries'
	| 'updateActivityEntries'
	| 'readRecipes'
	| 'logRecipe'
	| 'createRecipe'
	| 'updateRecipe'
	| 'deleteRecipes';

type ToolOutput = {
	[K in AppTool]: { tool: K; toolCallId: string; output: MyUITools[K]['output'] };
}[AppTool];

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
	/** Set once the chat is deleted, so a response still finishing can't save it back. */
	#discarded = false;

	constructor(
		readonly id: string,
		readonly userId: string,
		messages: MyUIMessage[],
		/** The user's meal names, sent with each request so the model can pick one. */
		getMeals: () => string[]
	) {
		// Bookkeeping for saves, never rendered, so it needn't be reactive.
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
				if (toolCall.dynamic) return;
				if (toolCall.toolName === 'readFoodEntries') void this.#answerReadFoodEntries(toolCall);
				if (toolCall.toolName === 'deleteFoodEntries')
					void this.#answerMissingEntries(
						'deleteFoodEntries',
						toolCall.toolCallId,
						toolCall.input.ids
					);
				if (toolCall.toolName === 'updateFoodEntries')
					void this.#answerMissingEntries(
						'updateFoodEntries',
						toolCall.toolCallId,
						toolCall.input.edits.map((edit) => edit.id)
					);
				if (toolCall.toolName === 'readActivityEntries')
					void this.#answerReadActivityEntries(toolCall);
				if (toolCall.toolName === 'deleteActivityEntries')
					void this.#answerMissingActivities(
						'deleteActivityEntries',
						toolCall.toolCallId,
						toolCall.input.ids
					);
				if (toolCall.toolName === 'updateActivityEntries')
					void this.#answerMissingActivities(
						'updateActivityEntries',
						toolCall.toolCallId,
						toolCall.input.edits.map((edit) => edit.id)
					);
				if (toolCall.toolName === 'readRecipes') void this.#answerReadRecipes(toolCall);
				if (toolCall.toolName === 'logRecipe')
					void this.#answerMissingRecipe('logRecipe', toolCall.toolCallId, toolCall.input.recipeId);
				if (toolCall.toolName === 'updateRecipe')
					void this.#answerMissingRecipe('updateRecipe', toolCall.toolCallId, toolCall.input.id);
				if (toolCall.toolName === 'deleteRecipes')
					void this.#answerMissingRecipes(toolCall.toolCallId, toolCall.input.ids);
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
	async answer(output: ToolOutput) {
		await this.chat.addToolOutput(output);
		this.persist();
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
		this.#saving = this.#saving
			.then(() =>
				this.#save.mutateAsync({
					userId: this.userId,
					chatId: this.id,
					messages,
					saved: this.#saved,
					title
				})
			)
			// The mutation already showed a toast. The next save retries what this one missed.
			.catch(() => {});
	}

	/** Stops a response in progress without saving anything again: the chat was deleted. */
	discard() {
		this.#discarded = true;
		if (this.chat.status === 'submitted' || this.chat.status === 'streaming') this.chat.stop();
	}

	/** Stops a response in progress and saves what arrived. */
	close() {
		if (this.chat.status === 'submitted' || this.chat.status === 'streaming') this.chat.stop();
		this.persist();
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

	/**
	 * A delete or edit whose ids match none of the user's entries has nothing to confirm, so the model hears
	 * it at once instead of the user seeing an empty card. Otherwise the card asks the user.
	 */
	async #answerMissingEntries(
		tool: 'deleteFoodEntries' | 'updateFoodEntries',
		toolCallId: string,
		ids: string[]
	) {
		try {
			const { entries, notFound } = await findEntriesToDelete(this.userId, ids);
			if (entries.length > 0) return;
			await this.answer(
				tool === 'deleteFoodEntries'
					? { tool, toolCallId, output: { deleted: [], cancelled: false, notFound } }
					: { tool, toolCallId, output: { updated: [], cancelled: false, notFound } }
			);
		} catch (error) {
			// The card reads the entries again and reports its own failure.
			console.error('Could not look up food entries to delete', error);
		}
	}

	async #answerReadFoodEntries({
		toolCallId,
		input
	}: {
		toolCallId: string;
		input: Parameters<typeof readFoodEntries>[1];
	}) {
		try {
			const output = await readFoodEntries(this.userId, input);
			await this.answer({ tool: 'readFoodEntries', toolCallId, output });
		} catch (error) {
			console.error('Could not read food entries for the chat', error);
			await this.chat.addToolOutput({
				tool: 'readFoodEntries',
				toolCallId,
				state: 'output-error',
				errorText: error instanceof Error ? error.message : 'The entries could not be read.'
			});
			this.persist();
		}
	}

	/** As `#answerMissingEntries`, for activities. */
	async #answerMissingActivities(
		tool: 'deleteActivityEntries' | 'updateActivityEntries',
		toolCallId: string,
		ids: string[]
	) {
		try {
			const { entries, notFound } = await findActivitiesToDelete(this.userId, ids);
			if (entries.length > 0) return;
			await this.answer(
				tool === 'deleteActivityEntries'
					? { tool, toolCallId, output: { deleted: [], cancelled: false, notFound } }
					: { tool, toolCallId, output: { updated: [], cancelled: false, notFound } }
			);
		} catch (error) {
			// The card reads the activities again and reports its own failure.
			console.error('Could not look up activities', error);
		}
	}

	async #answerReadActivityEntries({
		toolCallId,
		input
	}: {
		toolCallId: string;
		input: Parameters<typeof readActivityEntries>[1];
	}) {
		try {
			const output = await readActivityEntries(this.userId, input);
			await this.answer({ tool: 'readActivityEntries', toolCallId, output });
		} catch (error) {
			console.error('Could not read activities for the chat', error);
			await this.chat.addToolOutput({
				tool: 'readActivityEntries',
				toolCallId,
				state: 'output-error',
				errorText: error instanceof Error ? error.message : 'The activities could not be read.'
			});
			this.persist();
		}
	}

	async #answerReadRecipes({
		toolCallId,
		input
	}: {
		toolCallId: string;
		input: Parameters<typeof readRecipes>[1];
	}) {
		try {
			const output = await readRecipes(this.userId, input);
			await this.answer({ tool: 'readRecipes', toolCallId, output });
		} catch (error) {
			console.error('Could not read recipes for the chat', error);
			await this.chat.addToolOutput({
				tool: 'readRecipes',
				toolCallId,
				state: 'output-error',
				errorText: error instanceof Error ? error.message : 'The recipes could not be read.'
			});
			this.persist();
		}
	}

	/**
	 * A log or edit whose recipe id matches none of the user's recipes has nothing to confirm, so
	 * the model hears it at once instead of the user seeing an empty card.
	 */
	async #answerMissingRecipe(
		tool: 'logRecipe' | 'updateRecipe',
		toolCallId: string,
		recipeId: string
	) {
		try {
			const recipe = await findRecipeToLog(this.userId, recipeId);
			if (recipe) return;
			await this.answer(
				tool === 'logRecipe'
					? {
							tool,
							toolCallId,
							output: {
								logged: false,
								cancelled: false,
								notFound: true,
								recipeName: null,
								portions: null,
								meal: null,
								totals: null,
								foods: []
							}
						}
					: {
							tool,
							toolCallId,
							output: { updated: false, cancelled: false, notFound: true, recipe: null }
						}
			);
		} catch (error) {
			console.error('Could not look up recipe', error);
		}
	}

	async #answerMissingRecipes(toolCallId: string, ids: string[]) {
		try {
			const { recipes, notFound } = await findRecipesToDelete(this.userId, ids);
			if (recipes.length > 0) return;
			await this.answer({
				tool: 'deleteRecipes',
				toolCallId,
				output: { deleted: [], cancelled: false, notFound }
			});
		} catch (error) {
			console.error('Could not look up recipes to delete', error);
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
 * page and coming back. Opening another chat stops the previous one's response and saves it.
 */
export function openChat(
	id: string,
	userId: string,
	messages: MyUIMessage[],
	getMeals: () => string[]
): ChatSession {
	if (current?.id === id && current.userId === userId) return current;
	const previous = current;
	// Stopping writes the previous chat's state, so it waits until the page has finished deriving.
	if (previous) queueMicrotask(() => previous.close());
	current = new ChatSession(id, userId, messages, getMeals);
	return current;
}

/** The chat that was open last, so the Chat tab returns to it. */
export const lastChatId = () => current?.id;

/** Drops a deleted chat's session, so neither the Chat tab nor a late save brings it back. */
export function forgetChat(id: string) {
	if (current?.id !== id) return;
	current.discard();
	current = null;
}

// The conversation holds the diary's content, so another account must not see it. The page isn't
// reloaded on a logout or a switch.
onAccountChange(() => {
	const previous = current;
	current = null;
	if (previous?.chat.status === 'submitted' || previous?.chat.status === 'streaming')
		previous.chat.stop();
});

type ChatPageContext = {
	readonly session: ChatSession;
	/** The user's active meals, for the meal picker on a food entry card. */
	readonly meals: { id: string; name: string }[];
};

export const [getChatPageContext, setChatPageContext] = createContext<ChatPageContext>();
