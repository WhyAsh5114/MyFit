import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { getDailySteps } from '#lib/features/food-diary/activity-entry/queries/get-daily-steps.js';
import { getActivityDay } from '#lib/features/food-diary/activity-entry/queries/get-day.js';
import { getMacroMetricsByDate } from '#lib/features/food-diary/macro-metrics/queries/get-by-date.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, depends, parent }) => {
	const { ownerId } = await parent();
	const date = parseSelectedDay(params.date);
	const args = { userId: ownerId, date };

	const [activity, macroMetrics, week] = await Promise.all([
		getActivityDay(depends, args),
		getMacroMetricsByDate(depends, args),
		getDailySteps(depends, { userId: ownerId, from: date.subtract({ days: 6 }), to: date })
	]);
	return { day: date.toString(), ...activity, macroMetrics, week };
};
