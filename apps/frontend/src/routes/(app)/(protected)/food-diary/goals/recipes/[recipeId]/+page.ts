import { getFoodHistory } from '#lib/features/food-diary/food-entry/queries/get-history.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import type { PageLoad } from './$types';

/** The recipe to edit, the foods to pick from, and the names of the user's other recipes. */
export const load: PageLoad = async ({ params, depends, parent }) => {
	const { ownerId } = await parent();
	const [recipe, recipes, history] = await Promise.all([
		getRecipeById(depends, { userId: ownerId, id: params.recipeId }),
		getRecipes(depends, ownerId),
		getFoodHistory(depends, ownerId)
	]);
	return {
		recipe,
		takenNames: recipes.filter((other) => other.id !== params.recipeId).map((other) => other.name),
		history: history.foods
	};
};
