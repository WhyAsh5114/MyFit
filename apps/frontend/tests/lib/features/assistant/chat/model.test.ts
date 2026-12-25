import { describe, expect, it } from 'vitest';
import { chatTitle, messagesToRetry } from '#lib/features/assistant/chat/model.js';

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
