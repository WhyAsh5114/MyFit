import { getFoodHistory } from '#lib/features/food-diary/food-entry/queries/get-history.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import type { PageLoad } from './$types';

/** Every recipe, with what decides the day (today unless the link names one) and meal to log it in. */
export const load: PageLoad = async ({ url, depends, parent }) => {
	const { ownerId } = await parent();
	const [meals, history, recipes] = await Promise.all([
		getMeals(depends, ownerId),
		getFoodHistory(depends, ownerId),
		getRecipes(depends, ownerId)
	]);
	return {
		date: parseSelectedDay(url.searchParams.get('date') ?? undefined).toString(),
		meals,
		history,
		recipes
	};
};
