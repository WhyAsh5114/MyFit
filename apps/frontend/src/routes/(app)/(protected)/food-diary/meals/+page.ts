import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import type { PageLoad } from './$types';

/** The user's meals, and the diary day to go back to (today unless the link names one). */
export const load: PageLoad = async ({ url, depends, parent }) => {
	const { ownerId } = await parent();
	return {
		meals: await getMeals(depends, ownerId),
		date: parseSelectedDay(url.searchParams.get('date') ?? undefined).toString()
	};
};
