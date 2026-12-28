import { describe, expect, it } from 'vitest';
import {
	canRegenerate,
	chatTitle,
	messagesToRetry,
	messageVersion
} from '#lib/features/assistant/chat/model.js';

const user = (...parts: object[]) => ({ id: 'u', role: 'user', parts }) as never;

describe('chatTitle', () => {
	it('is the first typed message, on one line', () => {
		expect(chatTitle([user({ type: 'text', text: '  I ate\n two eggs ' })])).toBe('I ate two eggs');
	});

	it('skips a message with only a photo, and is null before any text', () => {
		const photo = { type: 'file', mediaType: 'image/jpeg', url: 'chat-image:x' };
		expect(chatTitle([user(photo)])).toBeNull();
		expect(chatTitle([user(photo), user({ type: 'text', text: 'what is this?' })])).toBe(
			'what is this?'
		);
	});

	it('shortens a long message', () => {
		const title = chatTitle([user({ type: 'text', text: 'word '.repeat(40) })]);
		expect(title!.length).toBeLessThanOrEqual(60);
		expect(title!.endsWith('…')).toBe(true);
	});
});

describe('messagesToRetry', () => {
	const question = user({ type: 'text', text: 'I ate yogurt' });
	const reply = (...parts: object[]) => ({ id: 'a', role: 'assistant', parts }) as never;
	const text = { type: 'text', text: 'Cut off in the' };
	const card = (state: string) => ({ type: 'tool-createFoodEntry', toolCallId: state, state });

	it('asks the question again when no reply arrived', () => {
		expect(messagesToRetry([question])).toEqual([question]);
	});

	it('drops a reply that was only cut-off text', () => {
		expect(messagesToRetry([question, reply(text)])).toEqual([question]);
	});

	it('keeps an answered card and drops what came after it', () => {
		const answered = card('output-available');
		expect(messagesToRetry([question, reply(answered, text, card('input-available'))])).toEqual([
			question,
			reply(answered)
		]);
	});

	it('keeps a tool call that failed, which the model has to hear about', () => {
		const failed = card('output-error');
		expect(messagesToRetry([question, reply(failed)])).toEqual([question, reply(failed)]);
	});
});

describe('canRegenerate', () => {
	const reply = (...parts: object[]) => ({ id: 'a', role: 'assistant', parts }) as never;
	const text = { type: 'text', text: 'You ate 1,200 kcal.' };
	const tool = (name: string) => ({
		type: `tool-${name}`,
		toolCallId: name,
		state: 'output-available'
	});

	it('allows an answer, with or without lookups', () => {
		expect(canRegenerate(reply(text))).toBe(true);
		expect(canRegenerate(reply(tool('readFoodEntries'), tool('webSearch'), text))).toBe(true);
	});

	it('refuses a reply with a card, which could be confirmed twice', () => {
		expect(canRegenerate(reply(tool('readFoodEntries'), tool('createFoodEntry'), text))).toBe(
			false
		);
	});
});

describe('messageVersion', () => {
	it('is the same after Postgres reorders the keys', () => {
		const sent = user({ type: 'tool-x', input: { name: 'Oats', kcal: 380 }, state: 'done' });
		const back = user({ state: 'done', type: 'tool-x', input: { kcal: 380, name: 'Oats' } });
		expect(messageVersion(back)).toBe(messageVersion(sent));
	});

	it('changes with the content and with the order of the parts', () => {
		const [a, b] = [
			{ type: 'text', text: 'a' },
			{ type: 'text', text: 'b' }
		];
		expect(messageVersion(user(a))).not.toBe(messageVersion(user(b)));
		expect(messageVersion(user(a, b))).not.toBe(messageVersion(user(b, a)));
	});
});
