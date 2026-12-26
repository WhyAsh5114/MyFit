import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import type { NewRow } from '@myfit/shared/client';
import { activityEntryKeys } from '../keys.js';
import { invalidateKeys } from '#lib/data/dependencies.js';

export const useCreateActivityEntry = () =>
	useMutation({
		mutationFn: async (data: NewRow<'ActivityEntry'>) => {
			const { orm } = await getDb();
			return await orm.activityEntry.create(data);
		},

		onSuccess: (data) => invalidateKeys(activityEntryKeys.byUser(data.userId))
	});
