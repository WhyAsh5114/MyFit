import { m } from '#lib/paraglide/messages.js';
import { whenLabel } from '#lib/features/assistant/tools/_common/local-time.js';
import type { PlannedActivityUpdate } from '#lib/features/assistant/tools/activity-entry/update.js';
import { formatNumber } from '#lib/format.js';

/** The values an edit changes, one row each, so an unchanged value never hides the change. */
export function changesOf({ before, after, changes }: PlannedActivityUpdate) {
	return [
		changes.name !== undefined && {
			label: m['chat.fieldName'](),
			before: before.name,
			after: after.name
		},
		changes.calories !== undefined && {
			label: m['chat.fieldCalories'](),
			before: `${formatNumber(before.calories)} kcal`,
			after: `${formatNumber(after.calories)} kcal`
		},
		changes.performedAt !== undefined && {
			label: m['chat.fieldTime'](),
			before: whenLabel(before.performedAt),
			after: whenLabel(after.performedAt)
		}
	].filter((row) => row !== false);
}
