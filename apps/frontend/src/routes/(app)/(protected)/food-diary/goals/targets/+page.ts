import { getActivityPreferences } from '#lib/features/food-diary/activity-preferences/queries/get.js';
import { getMacroMetrics } from '#lib/features/food-diary/macro-metrics/queries/get.js';
import { getMacroTargets } from '#lib/features/food-diary/macro-targets/queries/get.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ depends, parent }) => {
	const { ownerId } = await parent();
	const [macroTargets, macroMetrics, activityPreferences] = await Promise.all([
		getMacroTargets(depends, ownerId),
		getMacroMetrics(depends, ownerId),
		getActivityPreferences(depends, ownerId)
	]);
	return { macroTargets, macroMetrics, activityPreferences };
};
