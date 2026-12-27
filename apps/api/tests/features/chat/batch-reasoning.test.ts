import { convertArrayToReadableStream, convertReadableStreamToArray } from 'ai/test';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { batchReasoning } from '#src/features/chat/batch-reasoning.js';

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: 0 }));
afterEach(() => void vi.useRealTimers());

const delta = (id: string, text: string) => ({ type: 'reasoning-delta' as const, id, delta: text });

test('joins reasoning that arrives within the interval, and keeps its place before what follows', async () => {
	const stream = convertArrayToReadableStream([
		{ type: 'reasoning-start' as const, id: 'r' },
		delta('r', 'Two '),
		delta('r', 'eggs '),
		delta('r', 'are 155 kcal.'),
		{ type: 'reasoning-end' as const, id: 'r' },
		{ type: 'text-start' as const, id: 't' },
		{ type: 'text-delta' as const, id: 't', delta: 'Here' },
		{ type: 'text-delta' as const, id: 't', delta: ' you go' }
	]);
	expect(await convertReadableStreamToArray(stream.pipeThrough(batchReasoning()))).toEqual([
		{ type: 'reasoning-start', id: 'r' },
		delta('r', 'Two eggs are 155 kcal.'),
		{ type: 'reasoning-end', id: 'r' },
		{ type: 'text-start', id: 't' },
		{ type: 'text-delta', id: 't', delta: 'Here' },
		{ type: 'text-delta', id: 't', delta: ' you go' }
	]);
});

test('sends what it has once the interval passes, so a long thought keeps the connection busy', async () => {
	const transform = batchReasoning(1000);
	const writer = transform.writable.getWriter();
	const reader = transform.readable.getReader();
	const first = reader.read();
	await writer.write(delta('r', 'Two '));
	vi.setSystemTime(1000);
	await writer.write(delta('r', 'eggs'));
	expect((await first).value).toEqual(delta('r', 'Two eggs'));
	void writer.write(delta('r', ' and toast'));
	void writer.close();
	expect((await reader.read()).value).toEqual(delta('r', ' and toast'));
});

test('does not join two separate thoughts, or lose one the stream cuts off', async () => {
	const stream = convertArrayToReadableStream([delta('a', 'One'), delta('b', 'Two')]);
	expect(await convertReadableStreamToArray(stream.pipeThrough(batchReasoning()))).toEqual([
		delta('a', 'One'),
		delta('b', 'Two')
	]);
});
