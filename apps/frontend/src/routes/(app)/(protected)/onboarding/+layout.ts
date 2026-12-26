import { getGoal } from '#lib/features/food-diary/goal/queries/get.js';
import type { LayoutLoad } from './$types';

/** Onboarding fills the screen, without the app's menu, and starts from what is already saved. */
export const load: LayoutLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	return { fullScreen: true, goal: await getGoal(depends, ownerId) };
};
