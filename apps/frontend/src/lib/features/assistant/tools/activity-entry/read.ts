import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date';
import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import {
	unsavedFixedActivity,
	withGeneratedActivity
} from '#lib/domain/nutrition/generated-activity.js';
import { getActivityEntriesByDate } from '#lib/features/food-diary/activity-entry/queries/get-by-date.js';
import { getActivityPreferencesByDate } from '#lib/features/food-diary/activity-preferences/queries/get-by-date.js';
import { daysToRead } from '../_common/day-range.js';
import { localTime } from '../_common/local-time.js';

type Input = MyUITools['readActivityEntries']['input'];
type Output = MyUITools['readActivityEntries']['output'];

/** One day's activity, with the same total as its card in the diary. */
async function readDay(userId: string, date: CalendarDate): Promise<Output['days'][number]> {
	const [saved, preferences] = await Promise.all([
		getActivityEntriesByDate(noDepends, { userId, date }),
		getActivityPreferencesByDate(noDepends, { userId, date })
	]);
	// The diary saves a day's fixed activity when it is opened, so a day may not have it yet.
	const entries = withGeneratedActivity(
		saved,
		unsavedFixedActivity({
			userId,
			day: date.toString(),
			today: today(getLocalTimeZone()).toString(),
			startOfDay: date.toDate(getLocalTimeZone()),
			entries: saved,
			preferences
		})
	);
	const daily = entries.find((entry) => entry.systemGenerated);

	return {
		date: date.toString(),
		stepsCounted: preferences?.adjustmentType === 'Dynamic',
		daily: daily
			? {
					calories: daily.calories,
					steps: daily.quantityUnit === 'steps' ? daily.quantity : null
				}
			: null,
		entries: entries
			.filter((entry) => !entry.systemGenerated)
			.map((entry) => ({
				id: entry.id,
				time: localTime(entry.performedAt),
				name: entry.name,
				calories: entry.calories
			})),
		totalCalories: entries.reduce((sum, entry) => sum + entry.calories, 0)
	};
}

/**
 * Answers the model's `readActivityEntries` call from this device. What the Goals add for a day is
 * apart from the activities the user logged and has no id, so the model can't try to change it.
 * Throws a message the model can act on when the range is invalid.
 */
export async function readActivityEntries(userId: string, input: Input): Promise<Output> {
	return { days: await Promise.all(daysToRead(input).map((date) => readDay(userId, date))) };
}
