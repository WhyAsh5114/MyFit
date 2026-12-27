import type { MyUIMessage } from '@myfit/api';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { freshDb } from '#tests/lib/support/local-db.js';

vi.mock('$app/navigation', () => ({ invalidate: vi.fn(async () => {}) }));

const { openChat, forgetChat } =
	await import('#routes/(app)/(protected)/chat/components/chat.svelte.js');
const { useDeleteChat } = await import('#lib/features/assistant/chat/mutations/delete.js');
const { useSaveChat } = await import('#lib/features/assistant/chat/mutations/save.js');
const { getChatById } = await import('#lib/features/assistant/chat/queries/get-by-id.js');
const { getChats } = await import('#lib/features/assistant/chat/queries/get.js');
const { accountReady, publishOwner } =
	await import('#lib/services/account/account-session.svelte.js');
const { noDepends } = await import('#lib/data/dependencies.js');

const message = (id: string, role: 'user' | 'assistant', text: string): MyUIMessage => ({
	id,
	role,
	parts: [{ type: 'text', text }]
});

/** What the chat input sends. */
const typed = (text: string) => ({
	role: 'user' as const,
	parts: [{ type: 'text' as const, text }]
});

/** The server: a reply that streams until `finishReply`, and a title that waits for `sendTitle`. */
let finishReply: () => void;
let sendTitle: (title: string) => void;

beforeEach(async () => {
	await freshDb('u1');
	publishOwner('u1');
	await accountReady(noDepends);

	const title = new Promise<string>((resolve) => (sendTitle = resolve));
	vi.stubGlobal('fetch', async (url: string | URL | Request) => {
		if (String(url instanceof Request ? url.url : url).endsWith('/title'))
			return Response.json({ title: await title });
		const body = new ReadableStream({
			start(controller) {
				const send = (event: object) =>
					controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
				send({ type: 'start', messageId: crypto.randomUUID() });
				send({ type: 'text-start', id: 't' });
				send({ type: 'text-delta', id: 't', delta: 'Logged.' });
				finishReply = () => {
					send({ type: 'text-end', id: 't' });
					send({ type: 'finish' });
					controller.close();
				};
			}
		});
		return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
	});
});

afterEach(() => {
	// Drops the open chat, which outlives a test.
	publishOwner(null);
	vi.unstubAllGlobals();
});

const stored = (id: string) => getChatById(noDepends, { userId: 'u1', id });
const texts = (messages: MyUIMessage[] = []) =>
	messages.flatMap(({ parts }) => parts.map((part) => (part.type === 'text' ? part.text : '')));

/** Writes a chat the way another device's sync would, without the open session knowing. */
const saveElsewhere = (chatId: string, messages: MyUIMessage[]) =>
	useSaveChat().mutateAsync({ userId: 'u1', chatId, messages, saved: new Map() });

it('does not bring back a deleted chat when its title arrives late', async () => {
	const session = openChat('c1', 'u1', null, () => []);
	void session.send(typed('I ate yogurt'));
	await expect.poll(() => session.chat.status).toBe('streaming');
	finishReply();
	await expect.poll(async () => (await stored('c1'))?.messages.length).toBe(2);

	openChat('c2', 'u1', null, () => []);
	await useDeleteChat().mutateAsync({ userId: 'u1', id: 'c1' });
	forgetChat('c1');
	sendTitle('Yogurt');
	// Nothing observable marks a save that doesn't happen, so give it time to.
	await new Promise((resolve) => setTimeout(resolve, 100));

	expect(await stored('c1')).toBeNull();
});

it('does not save the previous account’s chat into the next one', async () => {
	const session = openChat('c1', 'u1', null, () => []);
	void session.send(typed('I ate yogurt'));
	await expect.poll(() => texts(session.chat.messages)).toEqual(['I ate yogurt', 'Logged.']);
	await expect.poll(async () => (await stored('c1'))?.messages.length).toBe(1);

	const db = await freshDb('u2');
	const failures = vi.spyOn(console, 'error').mockImplementation(() => {});
	publishOwner('u2');
	await expect.poll(() => session.chat.status).toBe('ready');
	await new Promise((resolve) => setTimeout(resolve, 100));

	expect(await db.orm.chat.all()).toEqual([]);
	expect(failures).not.toHaveBeenCalled();
	failures.mockRestore();
});

it('shows messages another device added, and keeps saving after them', async () => {
	const question = message('m1', 'user', 'I ate yogurt');
	const answer = message('m2', 'assistant', 'Logged.');
	await saveElsewhere('c1', [question]);
	openChat('c1', 'u1', (await stored('c1'))?.messages ?? null, () => []);

	await saveElsewhere('c1', [question, answer]);
	const session = openChat('c1', 'u1', (await stored('c1'))?.messages ?? null, () => []);
	expect(texts(session.chat.messages)).toEqual(['I ate yogurt', 'Logged.']);

	void session.send(typed('And a banana'));
	await expect
		.poll(async () => texts((await stored('c1'))?.messages))
		.toEqual(['I ate yogurt', 'Logged.', 'And a banana']);
});

it('shows a card another device answered as answered, so it is not confirmed twice', async () => {
	const card = (state: object): MyUIMessage[] => [
		{
			id: 'm1',
			role: 'assistant',
			parts: [
				{ type: 'tool-createActivityEntry', toolCallId: 'a', input: { name: 'Run' }, ...state }
			]
		} as unknown as MyUIMessage
	];
	const asking = card({ state: 'input-available' });
	const answered = card({ state: 'output-available', output: { logged: true } });
	openChat('c1', 'u1', asking, () => []);

	const session = openChat('c1', 'u1', answered, () => []);

	expect(session.chat.messages[0]?.parts[0]).toMatchObject({ state: 'output-available' });
});

it('starts empty when another device deleted the open chat', async () => {
	const question = message('m1', 'user', 'I ate yogurt');
	await saveElsewhere('c1', [question]);
	openChat('c1', 'u1', [question], () => []);

	await useDeleteChat().mutateAsync({ userId: 'u1', id: 'c1' });

	expect(openChat('c1', 'u1', null, () => []).chat.messages).toEqual([]);
});

it('keeps the open conversation when a save reloads its page', async () => {
	const session = openChat('c1', 'u1', null, () => []);
	void session.send(typed('I ate yogurt'));
	await expect.poll(() => session.chat.status).toBe('streaming');
	// A load that started before the first save finds no chat yet.
	expect(openChat('c1', 'u1', null, () => [])).toBe(session);

	finishReply();
	await expect.poll(async () => (await stored('c1'))?.messages.length).toBe(2);
	expect(openChat('c1', 'u1', (await stored('c1'))?.messages ?? null, () => [])).toBe(session);
	expect(await getChats(noDepends, 'u1')).toHaveLength(1);
});

/** A chat whose last message asks the user to confirm logging a run. */
const openWithCard = () =>
	openChat(
		'c1',
		'u1',
		[
			message('m1', 'user', 'I ran'),
			{
				id: 'm2',
				role: 'assistant',
				parts: [
					{
						type: 'tool-createActivityEntry',
						toolCallId: 'run',
						state: 'input-available',
						input: { name: 'Run', calories: 320 }
					}
				]
			}
		],
		() => []
	);

it('tells the model what a confirmed card did', async () => {
	const session = openWithCard();

	await session.confirm({
		tool: 'createActivityEntry',
		toolCallId: 'run',
		write: async () => 'saved',
		output: (written) => ({ logged: written === 'saved' })
	});

	expect(session.chat.messages[1]?.parts[0]).toMatchObject({
		state: 'output-available',
		output: { logged: true }
	});
});

it('keeps a card open when its write fails, so the user can try again', async () => {
	const session = openWithCard();

	await session.confirm({
		tool: 'createActivityEntry',
		toolCallId: 'run',
		write: () => Promise.reject(new Error('disk full')),
		output: () => ({ logged: true })
	});

	expect(session.chat.messages[1]?.parts[0]).toMatchObject({ state: 'input-available' });
});
