import { noDepends } from '#lib/data/dependencies.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';

/** Reads the recipe a `logRecipe` call names from this device, or `null` when it no longer exists. */
export const findRecipeToLog = (userId: string, recipeId: string) =>
	getRecipeById(noDepends, { userId, id: recipeId });
