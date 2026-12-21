import type { Row } from '@myfit/shared/client';
import { forQuantity } from '#lib/domain/nutrition/portion.js';
import { formatAmount, formatNumber } from '#lib/format.js';

/** The fields of a logged entry that its one-line summary reads. */
export type FoodDetailEntry = Pick<
	Row<'FoodEntry'>,
	'brands' | 'energyKcal_100g' | 'quantityG' | 'preferredUnit' | 'servingQuantity' | 'servingSize'
>;

/** Joins a number to its unit so a line never wraps between them. */
const NBSP = ' ';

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
