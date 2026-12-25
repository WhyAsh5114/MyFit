import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { activityEntryKeys } from '../keys.js';

type Args = { userId: string; ids: string[] };

/**
 * The activities a user logged with these ids. An id with no entry is left out, and so is the entry
 * the app generates for a day, which can't be edited.
 */
export const getActivityEntriesByIds = defineReader({
	keys: ({ userId }: Args) => [activityEntryKeys.byUser(userId)],
	read: async ({ userId, ids }) => {
		const { orm } = await getDb();
		return await orm.activityEntry
			.where({ userId, systemGenerated: false })
			.where((entry) => entry.id.in(ids))
			.all();
	}
});
