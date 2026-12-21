import { getFoodHistory } from '#lib/features/food-diary/food-entry/queries/get-history.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import type { PageLoad } from './$types';

/** The foods to pick from, and the names the new recipe can't take. */
export const load: PageLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	const [recipes, history] = await Promise.all([
		getRecipes(depends, ownerId),
		getFoodHistory(depends, ownerId)
	]);
	return { takenNames: recipes.map((recipe) => recipe.name), history: history.foods };
};
