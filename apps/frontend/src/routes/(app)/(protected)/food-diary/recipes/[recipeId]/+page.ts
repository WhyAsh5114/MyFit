import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import { momentOnDay } from '#lib/features/food-diary/_common/day-bounds.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import type { PageLoad } from './$types';

/** A recipe to log on the link's day (else today), with the meals to put its foods in. */
export const load: PageLoad = async ({ params, url, depends, parent }) => {
	const { ownerId } = await parent();
	const [meals, recipe] = await Promise.all([
		getMeals(depends, ownerId),
		getRecipeById(depends, { userId: ownerId, id: params.recipeId })
	]);
	const date = parseSelectedDay(url.searchParams.get('date') ?? undefined).toString();
	return {
		date,
		meals,
		recipe,
		eatenAt: momentOnDay(date),
		mealId: url.searchParams.get('meal-id')
	};
};
