import { expect, it } from 'vitest';
import { stepPortions } from '#lib/features/food-diary/recipe/portions.js';

it.each([
	[1, 1, 1.5],
	[1, -1, 0.5],
	[0.5, -1, 0.5],
	[0.7, 1, 1],
	[0, 1, 0.5]
] as const)('steps %d portions by %d to %d', (portions, direction, expected) => {
	expect(stepPortions(portions, direction)).toBe(expected);
});
