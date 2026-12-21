import type { Row } from '@myfit/shared/client';
import { totalMacros } from '#lib/domain/nutrition/portion.js';
import { formatNumber } from '#lib/format.js';

/** Joins a number to its unit so a line never wraps between them. */
const NBSP = '\u00a0';

/**
 * One line for a recipe in a list: its calories, then the names of its foods. The number comes
 * first because the row clamps the line.
 */
export function recipeDetail(
	ingredients: Pick<
		Row<'RecipeIngredient'>,
		| 'productName'
		| 'quantityG'
		| 'energyKcal_100g'
		| 'carbohydratesG_100g'
		| 'fatG_100g'
		| 'proteinsG_100g'
	>[]
) {
	const kcal = formatNumber(totalMacros(ingredients).kcal);
	return [`${kcal}${NBSP}kcal`, ingredients.map((food) => food.productName).join(', ')].join(' · ');
}
