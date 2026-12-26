import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { getActivityDay } from '#lib/features/food-diary/activity-entry/queries/get-day.js';
import { getActivityEntryById } from '#lib/features/food-diary/activity-entry/queries/get-by-id.js';
import { getFoodEntriesByDate } from '#lib/features/food-diary/food-entry/queries/get-by-date.js';
import { getMacroMetricsByDate } from '#lib/features/food-diary/macro-metrics/queries/get-by-date.js';
import { getMacroTargetsByDate } from '#lib/features/food-diary/macro-targets/queries/get-by-date.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, depends, parent }) => {
	const { ownerId } = await parent();
	const day = parseSelectedDay(params.date);
	const args = { userId: ownerId, date: day };

	const [activityEntry, foodEntries, activity, macroMetrics, macroTargets] = await Promise.all([
		getActivityEntryById(depends, { userId: ownerId, id: params.entryId }),
		getFoodEntriesByDate(depends, args),
		getActivityDay(depends, args),
		getMacroMetricsByDate(depends, args),
		getMacroTargetsByDate(depends, args)
	]);

	return {
		day,
		activityEntry,
		foodEntries,
		...activity,
		macroMetrics,
		macroTargets
	};
};
