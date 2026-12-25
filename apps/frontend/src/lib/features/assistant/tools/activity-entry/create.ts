import { fromDate, getLocalTimeZone, toCalendarDate } from '@internationalized/date';
import { noDepends } from '#lib/data/dependencies.js';
import { getActivityPreferencesByDate } from '#lib/features/food-diary/activity-preferences/queries/get-by-date.js';

/** Whether steps already count towards the day of `moment`, which the card then warns about. */
export async function areStepsCounted(userId: string, moment: Date): Promise<boolean> {
	const date = toCalendarDate(fromDate(moment, getLocalTimeZone()));
	const preferences = await getActivityPreferencesByDate(noDepends, { userId, date });
	return preferences?.adjustmentType === 'Dynamic';
}
