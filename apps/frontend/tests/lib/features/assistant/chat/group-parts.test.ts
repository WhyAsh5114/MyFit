import { describe, expect, it } from 'vitest';
import { groupParts, type FoodPart } from '#lib/features/assistant/chat/group-parts.js';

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
			{ key: 1, part: step },
			{ key: 2, part: toast }
		]);
	});

	it('has no groups for a message without parts', () => {
		expect(groupParts([])).toEqual([]);
	});
});
