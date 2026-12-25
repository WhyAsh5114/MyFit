import type { MyUIMessage } from '@myfit/api';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({ invalidate: vi.fn(async () => {}) }));

const { useSaveChat } = await import('#lib/features/assistant/chat/mutations/save.js');
const { getChatById } = await import('#lib/features/assistant/chat/queries/get-by-id.js');
const { noDepends } = await import('#lib/data/dependencies.js');
const { freshDb } = await import('#tests/lib/support/local-db.js');

const message = (id: string, role: 'user' | 'assistant', text: string): MyUIMessage => ({
	id,
	role,
	parts: [{ type: 'text', text }]
});

beforeEach(() => freshDb('u1'));

it('replaces a reply the chat dropped, so only the new one comes back', async () => {
	const { mutateAsync: save } = useSaveChat();
	const chat = { userId: 'u1', chatId: 'c1', saved: new Map<string, string>() };
	const question = message('m1', 'user', 'I ate yogurt');

	await save({ ...chat, messages: [question, message('m2', 'assistant', 'Cut off in the')] });
	await save({ ...chat, messages: [question, message('m3', 'assistant', 'Logged.')] });

	const stored = await getChatById(noDepends, { userId: 'u1', id: 'c1' });
	expect(stored?.messages.map(({ id }) => id)).toEqual(['m1', 'm3']);
});

it('removes a dropped reply even when nothing replaces it yet', async () => {
	const { mutateAsync: save } = useSaveChat();
	const chat = { userId: 'u1', chatId: 'c1', saved: new Map<string, string>() };
	const question = message('m1', 'user', 'I ate yogurt');

	await save({ ...chat, messages: [question, message('m2', 'assistant', 'Cut off in the')] });
	await save({ ...chat, messages: [question] });

	const stored = await getChatById(noDepends, { userId: 'u1', id: 'c1' });
	expect(stored?.messages.map(({ id }) => id)).toEqual(['m1']);
});
