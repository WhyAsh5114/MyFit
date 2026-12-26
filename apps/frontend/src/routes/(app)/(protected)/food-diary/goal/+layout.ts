import { getGoal } from '#lib/features/food-diary/goal/queries/get.js';
import type { LayoutLoad } from './$types';

/** The saved goal, for the overview and the page of each part. */
export const load: LayoutLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	return { goal: await getGoal(depends, ownerId) };
};
