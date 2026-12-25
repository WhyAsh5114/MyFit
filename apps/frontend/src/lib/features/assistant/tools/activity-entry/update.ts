import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import type { ActivityEntryChanges } from '#lib/features/food-diary/activity-entry/mutations/update-many.js';
import { getActivityEntriesByIds } from '#lib/features/food-diary/activity-entry/queries/get-by-ids.js';
import type { AnswerTool } from '../_common/answer-tool.js';
import { parseLocalDateTime } from '../_common/local-time.js';

type Edit = MyUITools['updateActivityEntries']['input']['edits'][number];

/** What an activity is, before and after an edit, as the card shows it. */
export type ActivityState = { name: string; calories: number; performedAt: Date };

export type PlannedActivityUpdate = {
	id: string;
	before: ActivityState;
	after: ActivityState;
	/** The fields to write; empty when the edit changes nothing the entry doesn't already have. */
	changes: ActivityEntryChanges;
};

/**
 * The edits a `updateActivityEntries` call asks for, read against the entries on this device rather
 * than taken from the model, so the card shows what will really change. Ids with no entry are
 * listed apart.
 */
export async function planActivityUpdates(userId: string, edits: Edit[]) {
	const entries = await getActivityEntriesByIds(noDepends, { userId, ids: edits.map((e) => e.id) });
	const byId = new Map(entries.map((entry) => [entry.id, entry]));

	const updates: PlannedActivityUpdate[] = [];
	const notFound = new Set<string>();
	for (const edit of edits) {
		const entry = byId.get(edit.id);
		if (!entry) {
			notFound.add(edit.id);
			continue;
		}
		if (updates.some((update) => update.id === edit.id)) continue; // a repeated id is applied once

		const before = { name: entry.name, calories: entry.calories, performedAt: entry.performedAt };
		const changes: ActivityEntryChanges = {};
		if (edit.name !== undefined && edit.name !== before.name) changes.name = edit.name;
		if (edit.calories !== undefined && edit.calories !== before.calories)
			changes.calories = edit.calories;
		// The model knows the time to the minute, so the same minute is no change.
		const performedAt = parseLocalDateTime(edit.performedAt);
		if (performedAt && performedAt.getTime() !== new Date(before.performedAt).setSeconds(0, 0))
			changes.performedAt = performedAt;

		updates.push({ id: entry.id, before, after: { ...before, ...changes }, changes });
	}
	return { updates, notFound: [...notFound] };
}

/** Answers at once when none of the ids match, as there is nothing to confirm. */
export const answerUpdateActivityEntries: AnswerTool<'updateActivityEntries'> = async (
	userId,
	{ edits }
) => {
	const { updates, notFound } = await planActivityUpdates(userId, edits);
	return updates.length > 0 ? null : { updated: [], cancelled: false, notFound };
};
