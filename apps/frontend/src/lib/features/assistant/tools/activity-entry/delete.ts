import type { MyUITools } from '@myfit/api';
import type { Row } from '@myfit/shared/client';
import { noDepends } from '#lib/data/dependencies.js';
import { getActivityEntriesByIds } from '#lib/features/food-diary/activity-entry/queries/get-by-ids.js';
import { localDay } from '#lib/features/food-diary/_common/day-bounds.js';
import type { AnswerTool } from '../_common/answer-tool.js';
import { localTime } from '../_common/local-time.js';

type Output = MyUITools['deleteActivityEntries']['output'];

/**
 * The activities a `deleteActivityEntries` call names, read from this device rather than taken from
 * the model, so the card shows what will really be deleted. Ids with no entry are listed apart.
 */
export async function findActivitiesToDelete(userId: string, ids: string[]) {
	const entries = await getActivityEntriesByIds(noDepends, { userId, ids });
	const found = new Set(entries.map((entry) => entry.id));
	return {
		entries: entries.toSorted((a, b) => a.performedAt.getTime() - b.performedAt.getTime()),
		notFound: [...new Set(ids)].filter((id) => !found.has(id))
	};
}

/** What the model is told an activity is, or was once it is deleted. */
export const summarizeActivity = ({
	name,
	calories,
	performedAt
}: Pick<Row<'ActivityEntry'>, 'name' | 'calories' | 'performedAt'>) =>
	({
		name,
		calories,
		date: localDay(performedAt),
		time: localTime(performedAt)
	}) satisfies Output['deleted'][number];

/** Answers at once when none of the ids match, as there is nothing to confirm. */
export const answerDeleteActivityEntries: AnswerTool<'deleteActivityEntries'> = async (
	userId,
	{ ids }
) => {
	const { entries, notFound } = await findActivitiesToDelete(userId, ids);
	return entries.length > 0 ? null : { deleted: [], cancelled: false, notFound };
};
