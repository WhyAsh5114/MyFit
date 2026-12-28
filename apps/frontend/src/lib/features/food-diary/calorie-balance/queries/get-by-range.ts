import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';
import { getDb } from '#lib/clients/idb-client.js';
import { defineReader, noDepends } from '#lib/data/dependencies.js';
import type { DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
import { judgeDay } from '#lib/domain/nutrition/day-verdict.js';
import {
	unsavedFixedActivity,
	withGeneratedActivity
} from '#lib/domain/nutrition/generated-activity.js';
import { forQuantity } from '#lib/domain/nutrition/portion.js';
import { dayBounds, localDay } from '../../_common/day-bounds.js';
import { activityEntryKeys } from '../../activity-entry/keys.js';
import { getActivityEntriesByRange } from '../../activity-entry/queries/get-by-range.js';
import { activityPreferencesKeys } from '../../activity-preferences/keys.js';
import { foodEntryKeys } from '../../food-entry/keys.js';
import { getFoodEntriesByRange } from '../../food-entry/queries/get-by-range.js';
import { macroMetricsKeys } from '../../macro-metrics/keys.js';
import { macroTargetsKeys } from '../../macro-targets/keys.js';

/** Entries by their diary day, in the order given. */
function groupByDay<Entry>(entries: Entry[], when: (entry: Entry) => Date) {
	const days = new Map<string, Entry[]>();
	for (const entry of entries) {
		const day = localDay(when(entry));
		const group = days.get(day);
		if (group) group.push(entry);
		else days.set(day, [entry]);
	}
	return days;
}

type Args = { userId: string; from: CalendarDate; to: CalendarDate };

/**
 * How each diary day with food from `from` to `to` went against its own calorie goal, oldest first.
 * A day gets the same goal and verdict here as on its own page.
 */
export const getCalorieBalanceByRange = defineReader({
	keys: ({ userId }: Args) => [
		foodEntryKeys.byUser(userId),
		activityEntryKeys.byUser(userId),
		activityPreferencesKeys.byUser(userId),
		macroMetricsKeys.byUser(userId),
		macroTargetsKeys.byUser(userId)
	],
	read: async (args): Promise<DayBalance[]> => {
		const { userId } = args;
		const { orm } = await getDb();
		// The keys above already cover these. Goals change rarely, so all of their versions are read
		// at once instead of one for each day.
		const [foods, activities, preferences, metrics, targets] = await Promise.all([
			getFoodEntriesByRange(noDepends, args),
			getActivityEntriesByRange(noDepends, args),
			orm.activityPreferences.where({ userId }).orderBy({ effectiveFrom: 'desc' }).all(),
			orm.macroMetrics.where({ userId }).orderBy({ effectiveFrom: 'desc' }).all(),
			orm.macroTargets.where({ userId }).orderBy({ effectiveFrom: 'desc' }).all()
		]);

		const todayDate = today(getLocalTimeZone()).toString();
		const activitiesByDay = groupByDay(activities, (entry) => entry.performedAt);
		return [...groupByDay(foods, (entry) => entry.eatenAt)].map(([day, foodEntries]) => {
			const { start, end } = dayBounds(parseDate(day));
			const inEffect = <Version extends { effectiveFrom: Date }>(versions: Version[]) =>
				versions.find((version) => version.effectiveFrom < end) ?? null;

			const saved = activitiesByDay.get(day) ?? [];
			const macroTargets = inEffect(targets);
			const finished = day < todayDate;
			const { stats, status } = judgeDay({
				macroMetrics: inEffect(metrics),
				macroTargets,
				foodEntries,
				activityEntries: withGeneratedActivity(
					saved,
					unsavedFixedActivity({
						userId,
						day,
						today: todayDate,
						startOfDay: start,
						entries: saved,
						preferences: inEffect(preferences)
					})
				),
				finished
			});
			return {
				day,
				finished,
				eaten: foodEntries.reduce(
					(sum, entry) => sum + forQuantity(entry.energyKcal_100g, entry.quantityG),
					0
				),
				goal: stats?.calorieGoal ?? null,
				burned: stats && stats.bmr + stats.caloriesBurned + stats.tef.total,
				weeklyCaloricChange: macroTargets?.weeklyCaloricChange ?? 0,
				status
			};
		});
	}
});
