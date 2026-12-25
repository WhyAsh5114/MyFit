import type { Row } from '@myfit/shared/client';
import type { NutritionData } from '@myfit/shared/nutrition';
import { forQuantity } from '#lib/domain/nutrition/portion.js';
import { amountOf, defaultPortion, unitOf } from '#lib/domain/nutrition/serving.js';
import { formatAmount, formatNumber, round } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';

/** The fields of a logged entry that its one-line summary reads. */
export type FoodDetailEntry = Pick<
	Row<'FoodEntry'>,
	'energyKcal_100g' | 'quantityG' | 'preferredUnit'
> &
	Partial<Pick<Row<'FoodEntry'>, 'brands' | 'servingQuantity' | 'servingSize'>>;

/** Joins a number to its unit so a line never wraps between them. */
const NBSP = '\u00a0';

/** What one serving of a food is called: its own name, such as "1 slice", or just "serving". */
export const servingName = ({ servingSize }: Pick<FoodDetailEntry, 'servingSize'>) =>
	servingSize || m['foodDiary.unitServing']();

/**
 * One line for a food in the user's history: kcal and amount at its last quantity, then the brand.
 * The numbers come first because the row clamps the line, and a long brand list must not hide them.
 */
export function foodDetail(entry: FoodDetailEntry) {
	const { brands, energyKcal_100g, quantityG } = entry;
	const kcal = formatNumber(forQuantity(energyKcal_100g, quantityG));
	const amount =
		unitOf(entry) === 'serving'
			? `${round(amountOf(entry), 1)} × ${servingName(entry)}`
			: `${formatAmount(quantityG)}${NBSP}g`;
	return [`${kcal}${NBSP}kcal`, amount, brands].filter(Boolean).join(' · ');
}

/** One line for a food database result: kcal per serving (or per 100 g), the serving, the brand. */
export function databaseFoodDetail(
	food: Pick<NutritionData, 'brands' | 'energyKcal_100g' | 'servingQuantity' | 'servingSize'>
) {
	const { quantityG, preferredUnit } = defaultPortion(food);
	const kcal = forQuantity(food.energyKcal_100g, quantityG);
	return [
		`${formatNumber(kcal)}${NBSP}kcal`,
		preferredUnit === 'serving' ? servingName(food) : `${quantityG}${NBSP}g`,
		food.brands
	]
		.filter(Boolean)
		.join(' · ');
}
