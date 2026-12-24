import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { activityEntryKeys } from '../keys.js';

/**
 * One activity a user logged, or `null` when it no longer exists. The entry the app generates for
 * the day counts as missing: it comes from the activity preferences and can't be edited.
 */
export const getActivityEntryById = defineReader({
	keys: ({ userId, id }: { userId: string; id: string }) => [activityEntryKeys.byId(userId, id)],
	read: async ({ userId, id }) => {
		const { orm } = await getDb();
		return await orm.activityEntry.where({ id, userId, systemGenerated: false }).first();
	}
});
