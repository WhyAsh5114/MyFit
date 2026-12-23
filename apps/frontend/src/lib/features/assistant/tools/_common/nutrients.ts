import { OPTIONAL_NUTRIENT_FIELDS } from '@myfit/shared/nutrition';
import { forQuantity } from '#lib/domain/nutrition/portion.js';

/** Rounds calories, grams and macros to one decimal place for model tool outputs. */
export const round = (value: number) => Math.round(value * 10) / 10;

// Micronutrients are small (a few µg), so they keep more places than the macros do.
const roundFine = (value: number) => Math.round(value * 1000) / 1000;

export type Nutrients = Record<string, number>;

/** The optional nutrients a food has a value for, scaled to the quantity and keyed without `_100g`. */
export function extraNutrients(food: Record<string, unknown>, quantityG: number): Nutrients {
	const result: Nutrients = {};
	for (const { key } of OPTIONAL_NUTRIENT_FIELDS) {
		const value = food[key];
		if (typeof value === 'number')
			result[key.replace(/_100g$/, '')] = roundFine(forQuantity(value, quantityG));
	}
	return result;
}

/** The sum of each nutrient across `all`, counting only the items that have it. */
export function sumNutrients(all: Nutrients[]): Nutrients {
	const total: Nutrients = {};
	for (const nutrients of all)
		for (const [key, value] of Object.entries(nutrients)) total[key] = (total[key] ?? 0) + value;
	for (const key of Object.keys(total)) total[key] = roundFine(total[key]);
	return total;
}
