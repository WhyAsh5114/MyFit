import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	return { recipes: await getRecipes(depends, ownerId) };
};
