import type { NewRow } from '@myfit/shared/client';
import type { ActivityFormSchema } from './schema.js';

/**
 * The unit of an activity the user logged. The table needs a quantity and a unit, but a logged
 * activity has only calories, so it counts as one of itself and the UI shows no amount.
 */
export const LOGGED_ACTIVITY_UNIT = 'entry';

/** The row to store for an activity the user logs, dated `performedAt`. */
export function activityFormToActivityEntry(
	form: ActivityFormSchema,
	performedAt: Date,
	userId: string
): NewRow<'ActivityEntry'> {
	return {
		...form,
		performedAt,
		quantity: 1,
		quantityUnit: LOGGED_ACTIVITY_UNIT,
		systemGenerated: false,
		userId
	};
}
