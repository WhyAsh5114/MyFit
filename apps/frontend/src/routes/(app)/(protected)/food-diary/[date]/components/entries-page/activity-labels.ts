import { formatNumber } from '#lib/format.js';
import { LOGGED_ACTIVITY_UNIT } from '#lib/features/food-diary/activity-entry/model/mapper.js';
import { m } from '#lib/paraglide/messages.js';
import type { Row } from '@myfit/shared/client';

type Entry = Pick<Row<'ActivityEntry'>, 'name' | 'quantity' | 'quantityUnit' | 'systemGenerated'>;

/**
 * An entry the app generates keeps an English name in the database so it reads the same on every
 * device; the UI names it in the app's language by its unit instead.
 */
export function activityName(entry: Entry) {
	if (!entry.systemGenerated) return entry.name;
	if (entry.quantityUnit === 'steps') return m['foodDiary.activity.dailySteps']();
	if (entry.quantityUnit === 'day') return m['foodDiary.activity.dailyFixed']();
	return entry.name;
}

/** How much was done, or null for an activity the user logged, which has only calories. */
export function activityAmount(entry: Entry) {
	if (entry.quantityUnit === LOGGED_ACTIVITY_UNIT) return null;
	const count = formatNumber(entry.quantity);
	if (entry.quantityUnit === 'steps') return m['foodDiary.activity.steps']({ count });
	if (entry.quantityUnit === 'day') return m['foodDiary.activity.days']({ count });
	return `${count} ${entry.quantityUnit}`;
}
