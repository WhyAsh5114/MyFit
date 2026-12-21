import type { Row } from '@myfit/shared/client';
import type { NutritionData } from '@myfit/shared/nutrition';
import { forQuantity } from '#lib/domain/nutrition/portion.js';
import { formatAmount, formatNumber } from '#lib/format.js';

/** The fields of a logged entry that its one-line summary reads. */
export type FoodDetailEntry = Pick<
	Row<'FoodEntry'>,
	'energyKcal_100g' | 'quantityG' | 'preferredUnit'
> &
	Partial<Pick<Row<'FoodEntry'>, 'brands' | 'servingQuantity' | 'servingSize'>>;

/** Joins a number to its unit so a line never wraps between them. */
const NBSP = '\u00a0';

/**
 * One line for a food in the user's history: kcal and amount at its last quantity, then the brand.
 * The numbers come first because the row clamps the line, and a long brand list must not hide them.
 */
export function foodDetail(entry: FoodDetailEntry) {
	const { brands, energyKcal_100g, quantityG, preferredUnit, servingQuantity, servingSize } = entry;
	const kcal = formatNumber(forQuantity(energyKcal_100g, quantityG));
	const amount =
		preferredUnit === 'serving' && servingQuantity && servingSize
			? `${Math.round((quantityG / servingQuantity) * 10) / 10} × ${servingSize}`
			: `${formatAmount(quantityG)}${NBSP}g`;
	return [`${kcal}${NBSP}kcal`, amount, brands].filter(Boolean).join(' · ');
}

/** One line for a food database result: kcal per serving (or per 100 g), the serving, the brand. */
export function databaseFoodDetail(
	food: Pick<NutritionData, 'brands' | 'energyKcal_100g' | 'servingQuantity' | 'servingSize'>
) {
	const serving = food.servingSize && food.servingQuantity;
	const kcal = serving
		? forQuantity(food.energyKcal_100g, food.servingQuantity ?? 0)
		: food.energyKcal_100g;
	return [
		`${formatNumber(kcal)}${NBSP}kcal`,
		serving ? food.servingSize : `100${NBSP}g`,
		food.brands
	]
		.filter(Boolean)
		.join(' · ');
}
