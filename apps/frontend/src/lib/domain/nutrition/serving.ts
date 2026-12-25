import type { Row } from '@myfit/shared/client';

type Serving = Partial<Pick<Row<'FoodEntry'>, 'servingQuantity'>>;
type Portion = Pick<Row<'FoodEntry'>, 'quantityG' | 'preferredUnit'>;

/**
 * The grams in one serving, or null when the food has no serving to count in. Only the weight
 * matters, and the food database has foods where it is missing or 0. The name is just a label.
 */
export function servingGrams({ servingQuantity }: Serving): number | null {
	return servingQuantity && servingQuantity > 0 ? servingQuantity : null;
}

/** The unit an amount is shown and typed in: grams when the food has no serving to count in. */
export const unitOf = (food: Serving & Pick<Portion, 'preferredUnit'>) =>
	servingGrams(food) === null ? 'g' : food.preferredUnit;

/** The grams in one of the food's units. */
const gramsPerUnit = (food: Serving & Pick<Portion, 'preferredUnit'>) =>
	food.preferredUnit === 'serving' ? (servingGrams(food) ?? 1) : 1;

/** The food's quantity in its unit. Unrounded. */
export const amountOf = (food: Serving & Portion) => food.quantityG / gramsPerUnit(food);

/** The grams in `amount` of the food's unit. */
export const gramsFor = (food: Serving & Pick<Portion, 'preferredUnit'>, amount: number) =>
	amount * gramsPerUnit(food);

/** What a food starts at before the user picks an amount: one serving, or 100 g without one. */
export function defaultPortion(food: Serving): Portion {
	const grams = servingGrams(food);
	if (grams === null) return { quantityG: 100, preferredUnit: 'g' };
	return { quantityG: grams, preferredUnit: 'serving' };
}
