import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import { momentOnDay } from '#lib/features/food-diary/_common/day-bounds.js';
import type { PageLoad } from './$types';

/** A recipe to log on the day, with the meals to put its foods in. */
export const load: PageLoad = async ({ params, url, depends, parent }) => {
	const { ownerId } = await parent();
	const [meals, recipe] = await Promise.all([
		getMeals(depends, ownerId),
		getRecipeById(depends, { userId: ownerId, id: params.recipeId })
	]);
	return {
		meals,
		recipe,
		eatenAt: momentOnDay(params.date),
		mealId: url.searchParams.get('meal-id')
	};
};
