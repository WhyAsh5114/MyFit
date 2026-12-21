import { historyFoodKey, type HistoryEntryLike } from '#lib/domain/food-history/rank.js';

/**
 * A row in the recipe's food picker, by its stable id: one of your foods by its group key, or a
 * food from the food database by its id.
 */
export type PickerFood = { history: string } | { database: string };

/** The key `picks` stores a row under. */
export const pickerFoodKey = (food: PickerFood) =>
	'history' in food ? `history:${food.history}` : `database:${food.database}`;

type Ingredient = { id: string } & Pick<HistoryEntryLike, 'productName' | 'brands'>;

/**
 * The ingredient a picker row stands for, so its + shows as added and takes that ingredient out.
 * `picks` maps each row the user added (by `pickerFoodKey`) to the ingredient it made. Many database
 * foods share a name, so a database row is only ever matched through `picks`. One of your foods may
 * also match an ingredient by name and brand, which is what Your foods groups by, when no row picked
 * that ingredient: this marks the foods a saved recipe already holds.
 */
export function pickedIngredientId(
	food: PickerFood,
	picks: ReadonlyMap<string, string>,
	ingredients: readonly Ingredient[]
): string | undefined {
	const picked = picks.get(pickerFoodKey(food));
	if (picked !== undefined && ingredients.some((ingredient) => ingredient.id === picked)) {
		return picked;
	}
	if (!('history' in food)) return undefined;
	const pickedIds = new Set(picks.values());
	return ingredients.find(
		(ingredient) => !pickedIds.has(ingredient.id) && historyFoodKey(ingredient) === food.history
	)?.id;
}
