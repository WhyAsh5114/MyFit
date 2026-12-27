import { foldText } from '#lib/domain/food-history/rank.js';
import { forQuantity } from '#lib/domain/nutrition/portion.js';

type Food = { productName: string; quantityG: number; energyKcal_100g: number };

/**
 * Orders a recipe's foods by the calories they add, most first, so the food that makes a recipe
 * heavy is on top. Equal foods fall back to their names. Ingredients have no stored position, so
 * every list of a recipe's foods uses this order.
 */
export const heaviestFirst = (a: Food, b: Food) =>
	forQuantity(b.energyKcal_100g, b.quantityG) - forQuantity(a.energyKcal_100g, a.quantityG) ||
	foldText(a.productName).localeCompare(foldText(b.productName));

/**
 * Orders food entries by when they were eaten. Foods logged together, such as a recipe's, share one
 * time, so they keep the order a recipe lists them in.
 */
export const oldestFirst = (a: Food & { eatenAt: Date }, b: Food & { eatenAt: Date }) =>
	a.eatenAt.getTime() - b.eatenAt.getTime() || heaviestFirst(a, b);
