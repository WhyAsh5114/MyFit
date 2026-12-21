import { foldText } from '#lib/domain/food-history/rank.js';
import { forQuantity, type MacrosPer100g } from '#lib/domain/nutrition/portion.js';

/** Orders recipes by name. */
export const byName = (a: { name: string }, b: { name: string }) =>
	foldText(a.name).localeCompare(foldText(b.name));

type Food = MacrosPer100g & { productName: string; quantityG: number };

/**
 * Orders a recipe's foods by the calories they add, most first, so the food that makes a recipe
 * heavy is on top. Equal foods fall back to their names. Ingredients have no stored position, so
 * every list of a recipe's foods uses this order.
 */
export const heaviestFirst = (a: Food, b: Food) =>
	forQuantity(b.energyKcal_100g, b.quantityG) - forQuantity(a.energyKcal_100g, a.quantityG) ||
	foldText(a.productName).localeCompare(foldText(b.productName));
