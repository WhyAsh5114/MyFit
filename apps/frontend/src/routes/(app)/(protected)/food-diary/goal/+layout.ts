import { getActivityPreferences } from '#lib/features/food-diary/activity-preferences/queries/get.js';
import { getMacroMetrics } from '#lib/features/food-diary/macro-metrics/queries/get.js';
import { getMacroTargets } from '#lib/features/food-diary/macro-targets/queries/get.js';
import { toGoal } from '#lib/features/food-diary/goal/save-goal.js';
import type { LayoutLoad } from './$types';

/** The saved goal, for the overview and the page of each part. */
export const load: LayoutLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	const [macroTargets, macroMetrics, activityPreferences] = await Promise.all([
		getMacroTargets(depends, ownerId),
		getMacroMetrics(depends, ownerId),
		getActivityPreferences(depends, ownerId)
	]);
	return { goal: toGoal({ macroTargets, macroMetrics, activityPreferences }) };
};
