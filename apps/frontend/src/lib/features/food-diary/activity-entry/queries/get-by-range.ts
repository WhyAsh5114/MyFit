import type { CalendarDate } from '@internationalized/date';
import { and } from '@prisma-idb/client-idb/orm';
import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { dayBounds } from '../../_common/day-bounds.js';
import { activityEntryKeys } from '../keys.js';

type Args = { userId: string; from: CalendarDate; to: CalendarDate };

/** A user's activity entries from the start of `from` to the end of `to`, oldest first. */
export const getActivityEntriesByRange = defineReader({
	keys: ({ userId }: Args) => [activityEntryKeys.byUser(userId)],
	read: async ({ userId, from, to }) => {
		const start = dayBounds(from).start;
		const end = dayBounds(to).end;
		const { orm } = await getDb();
		return await orm.activityEntry
			.where({ userId })
			.where((a) => and(a.performedAt.gte(start), a.performedAt.lt(end)))
			.orderBy({ performedAt: 'asc' })
			.all();
	}
});
