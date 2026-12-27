import { describe, expect, it } from 'vitest';
import { endsInStep, groupParts, type FoodPart } from '#lib/features/assistant/chat/group-parts.js';

const food = (toolCallId: string): FoodPart => ({
	type: 'tool-createFoodEntry',
	toolCallId,
	state: 'input-streaming',
	input: undefined
});
const text = { type: 'text' as const, text: 'Here you go' };

describe('groupParts', () => {
	it('puts foods proposed one after another in one group', () => {
		const [eggs, toast, tea] = [food('eggs'), food('toast'), food('tea')];
		expect(groupParts([text, eggs, toast, tea, text])).toEqual([
			{ key: 0, part: text },
			{ key: 1, foods: [eggs, toast, tea] },
			{ key: 4, part: text }
		]);
	});

	it('leaves a food on its own as a part, and keeps foods of separate steps apart', () => {
		const [eggs, toast] = [food('eggs'), food('toast')];
		const step = { type: 'step-start' as const };
		expect(groupParts([eggs, step, toast])).toEqual([
			{ key: 0, part: eggs },
			{ key: 1, steps: [step] },
			{ key: 2, part: toast }
		]);
	});

	it('puts thinking and lookups in one group, up to what the user reads', () => {
		const step = { type: 'step-start' as const };
		const thought = { type: 'reasoning' as const, text: 'Look it up' };
		const search = {
			type: 'tool-searchFoods' as const,
			toolCallId: 's',
			state: 'input-streaming' as const,
			input: undefined
		};
		expect(groupParts([step, thought, search, step, thought, text, step, search])).toEqual([
			{ key: 0, steps: [step, thought, search, step, thought] },
			{ key: 5, part: text },
			{ key: 6, steps: [step, search] }
		]);
	});

	it('has no groups for a message without parts', () => {
		expect(groupParts([])).toEqual([]);
	});
});

describe('endsInStep', () => {
	const thought = { type: 'reasoning' as const, text: 'Look it up' };

	it.each([
		[true, 'a reply that is still thinking', 'assistant' as const, [text, thought]],
		[false, 'a reply that got to its text', 'assistant' as const, [thought, text]],
		[false, 'a reply without parts', 'assistant' as const, []],
		[false, 'a message of the user', 'user' as const, [text]]
	])('is %s for %s', (expected, _what, role, parts) => {
		expect(endsInStep({ id: '1', role, parts })).toBe(expected);
	});

	it('is false for a chat without messages', () => {
		expect(endsInStep(undefined)).toBe(false);
	});
});
