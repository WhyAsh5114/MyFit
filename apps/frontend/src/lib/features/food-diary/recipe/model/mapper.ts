import type { NewRow, Row } from '@myfit/shared/client';
import type { NutritionData } from '@myfit/shared/nutrition';
import type { FoodEntryFormSchema } from '../../food-entry/model/schema.js';
import { recipeIngredientSchema, type RecipeIngredientSchema } from './schema.js';

/**
 * A food the user logged before, as a new ingredient at the amount they last logged. Parsing drops
 * the entry's id, time, meal and owner.
 */
export const foodEntryToIngredient = (entry: Row<'FoodEntry'>): RecipeIngredientSchema =>
	recipeIngredientSchema.parse({ ...entry, id: crypto.randomUUID() });

/** A food from the food database as a new ingredient: one serving when it has one, else 100 g. */
export function nutritionDataToIngredient(food: NutritionData): RecipeIngredientSchema {
	const serving = food.servingSize && food.servingQuantity !== null;
	return recipeIngredientSchema.parse({
		...food,
		id: crypto.randomUUID(),
		quantityG: serving ? food.servingQuantity : 100,
		preferredUnit: serving ? 'serving' : 'g'
	});
}

/** A stored ingredient as the row to write under `recipeId`. */
export const ingredientToRow = (
	ingredient: RecipeIngredientSchema,
	recipeId: string
): NewRow<'RecipeIngredient'> => ({ ...ingredient, recipeId });

/**
 * The food entries that logging a recipe adds: each ingredient as its own entry, its amount times
 * `portions`, at `eatenAt` in `mealId`. The entries keep no link to the recipe, so editing or
 * deleting the recipe later never changes the diary.
 */
export function recipeToFoodEntries(
	ingredients: readonly Row<'RecipeIngredient'>[],
	{ eatenAt, mealId, portions }: { eatenAt: Date; mealId: string | null; portions: number }
): FoodEntryFormSchema[] {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the ingredient's own keys stay behind
	return ingredients.map(({ id, recipeId, ...food }) => ({
		...food,
		quantityG: food.quantityG * portions,
		eatenAt,
		mealId
	}));
}
