import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date';
import { defineReader, noDepends } from '#lib/data/dependencies.js';
import {
	unsavedFixedActivity,
	withGeneratedActivity
} from '#lib/domain/nutrition/generated-activity.js';
import { activityPreferencesKeys } from '../../activity-preferences/keys.js';
import { getActivityPreferencesByDate } from '../../activity-preferences/queries/get-by-date.js';
import { activityEntryKeys } from '../keys.js';
import { getActivityEntriesByDate } from './get-by-date.js';

type Args = { userId: string; date: CalendarDate };

/**
 * One diary day's activity, with the fixed amount its goal adds. That amount is known from the
 * preferences, so the day counts it before it is saved.
 */
export const getActivityDay = defineReader({
	keys: ({ userId, date }: Args) => [
		activityEntryKeys.byDate(userId, date.toString()),
		activityPreferencesKeys.byDate(userId, date.toString())
	],
	read: async (args) => {
		// The keys above already cover these.
		const [saved, activityPreferences] = await Promise.all([
			getActivityEntriesByDate(noDepends, args),
			getActivityPreferencesByDate(noDepends, args)
		]);
		const fixedActivity = unsavedFixedActivity({
			userId: args.userId,
			day: args.date.toString(),
			today: today(getLocalTimeZone()).toString(),
			startOfDay: args.date.toDate(getLocalTimeZone()),
			entries: saved,
			preferences: activityPreferences
		});
		return {
			activityEntries: withGeneratedActivity(saved, fixedActivity),
			/** Saved by `SyncHealthData`; until then it is already in `activityEntries`. */
			fixedActivity,
			activityPreferences
		};
	}
});
