import { getLocalTimeZone, today } from '@internationalized/date';
import {
	unsavedFixedActivity,
	withGeneratedActivity
} from '#lib/domain/nutrition/generated-activity.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { getActivityEntriesByDate } from '#lib/features/food-diary/activity-entry/queries/get-by-date.js';
import { getActivityEntryById } from '#lib/features/food-diary/activity-entry/queries/get-by-id.js';
import { getActivityPreferencesByDate } from '#lib/features/food-diary/activity-preferences/queries/get-by-date.js';
import { getFoodEntriesByDate } from '#lib/features/food-diary/food-entry/queries/get-by-date.js';
import { getMacroMetricsByDate } from '#lib/features/food-diary/macro-metrics/queries/get-by-date.js';
import { getMacroTargetsByDate } from '#lib/features/food-diary/macro-targets/queries/get-by-date.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, depends, parent }) => {
	const { ownerId } = await parent();
	const day = parseSelectedDay(params.date);
	const args = { userId: ownerId, date: day };

	const [
		activityEntry,
		foodEntries,
		activityEntries,
		activityPreferences,
		macroMetrics,
		macroTargets
	] = await Promise.all([
		getActivityEntryById(depends, { userId: ownerId, id: params.entryId }),
		getFoodEntriesByDate(depends, args),
		getActivityEntriesByDate(depends, args),
		getActivityPreferencesByDate(depends, args),
		getMacroMetricsByDate(depends, args),
		getMacroTargetsByDate(depends, args)
	]);

	// The day's fixed activity counts here too, or the bars would disagree with the diary.
	const fixedActivity = unsavedFixedActivity({
		userId: ownerId,
		day: day.toString(),
		today: today(getLocalTimeZone()).toString(),
		startOfDay: day.toDate(getLocalTimeZone()),
		entries: activityEntries,
		preferences: activityPreferences
	});

	return {
		day,
		activityEntry,
		foodEntries,
		activityEntries: withGeneratedActivity(activityEntries, fixedActivity),
		activityPreferences,
		macroMetrics,
		macroTargets
	};
};
