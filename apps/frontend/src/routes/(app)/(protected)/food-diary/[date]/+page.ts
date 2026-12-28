import { getActivityDay } from '#lib/features/food-diary/activity-entry/queries/get-day.js';
import { getFoodEntriesByDate } from '#lib/features/food-diary/food-entry/queries/get-by-date.js';
import { getMacroMetricsByDate } from '#lib/features/food-diary/macro-metrics/queries/get-by-date.js';
import { getMacroTargetsByDate } from '#lib/features/food-diary/macro-targets/queries/get-by-date.js';
import { getMeals } from '#lib/features/food-diary/meals/queries/get.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { AVERAGE_DAYS } from '#lib/domain/nutrition/calorie-balance.js';
import {
	calendarDays,
	everyDay,
	finishedDays
} from '#lib/features/food-diary/calorie-balance/days.js';
import { getCalorieBalanceByRange } from '#lib/features/food-diary/calorie-balance/queries/get-by-range.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, url, depends, parent }) => {
	// Set while the calendar is open, to the month it shows.
	const month = calendarDays(url.searchParams.get('month'));
	const { ownerId } = await parent();
	const date = parseSelectedDay(params.date);
	const args = { userId: ownerId, date };
	const week = finishedDays(date, AVERAGE_DAYS);

	const [meals, foodEntries, activity, macroMetrics, macroTargets, weekBalances, calendarBalances] =
		await Promise.all([
			getMeals(depends, ownerId),
			getFoodEntriesByDate(depends, args),
			getActivityDay(depends, args),
			getMacroMetricsByDate(depends, args),
			getMacroTargetsByDate(depends, args),
			getCalorieBalanceByRange(depends, { userId: ownerId, ...week }),
			month ? getCalorieBalanceByRange(depends, { userId: ownerId, ...month }) : []
		]);
	return {
		day: date.toString(),
		meals,
		foodEntries,
		...activity,
		macroMetrics,
		macroTargets,
		week: everyDay(weekBalances, week),
		calendarBalances
	};
};
