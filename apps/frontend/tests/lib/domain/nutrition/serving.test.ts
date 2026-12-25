import { describe, expect, it } from 'vitest';
import {
	amountOf,
	defaultPortion,
	gramsFor,
	servingGrams,
	unitOf
} from '#lib/domain/nutrition/serving.js';

const slice = { servingQuantity: 30 };

const noServing = [
	['no weight', {}],
	['an empty weight', { servingQuantity: null }],
	['a weight of 0', { servingQuantity: 0 }],
	['a negative weight', { servingQuantity: -30 }]
] as const;

describe('a food with a serving', () => {
	it('weighs what its serving weighs', () => {
		expect(servingGrams(slice)).toBe(30);
	});

	it('is counted in the unit the user prefers', () => {
		expect(unitOf({ ...slice, preferredUnit: 'serving' })).toBe('serving');
		expect(unitOf({ ...slice, preferredUnit: 'g' })).toBe('g');
	});

	it('converts between servings and grams', () => {
		expect(amountOf({ ...slice, preferredUnit: 'serving', quantityG: 75 })).toBe(2.5);
		expect(gramsFor({ ...slice, preferredUnit: 'serving' }, 2.5)).toBe(75);
	});

	it('keeps grams as they are when the user prefers grams', () => {
		expect(amountOf({ ...slice, preferredUnit: 'g', quantityG: 75 })).toBe(75);
		expect(gramsFor({ ...slice, preferredUnit: 'g' }, 75)).toBe(75);
	});

	it('starts at one serving', () => {
		expect(defaultPortion(slice)).toEqual({ quantityG: 30, preferredUnit: 'serving' });
	});
});

describe.each(noServing)('a food whose serving has %s', (_, food) => {
	it('is counted in grams, even when servings are preferred', () => {
		expect(servingGrams(food)).toBeNull();
		expect(unitOf({ ...food, preferredUnit: 'serving' })).toBe('g');
		expect(amountOf({ ...food, preferredUnit: 'serving', quantityG: 50 })).toBe(50);
		expect(gramsFor({ ...food, preferredUnit: 'serving' }, 50)).toBe(50);
	});

	it('starts at 100 g', () => {
		expect(defaultPortion(food)).toEqual({ quantityG: 100, preferredUnit: 'g' });
	});
});
