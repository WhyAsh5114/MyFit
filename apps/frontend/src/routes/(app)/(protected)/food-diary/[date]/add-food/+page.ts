import { getFoodHistory } from '#lib/features/food-diary/food-entry/queries/get-history.js';
import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import type { PageLoad } from './$types';

// The search text is filtered in the page, so typing never reruns this load.
export const load: PageLoad = async ({ params, depends, parent }) => {
	const { ownerId } = await parent();
	const [meals, history, recipes] = await Promise.all([
		getMeals(depends, ownerId),
		getFoodHistory(depends, ownerId),
		getRecipes(depends, ownerId)
	]);
	return { date: params.date, meals, history, recipes };
};
