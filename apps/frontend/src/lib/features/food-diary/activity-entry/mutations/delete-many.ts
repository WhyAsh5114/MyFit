import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { activityEntryKeys } from '../keys.js';

/**
 * Deletes several activities a user logged in one write, all or none, and resolves to the ones it
 * deleted. An entry another write removed first is skipped.
 */
export const useDeleteActivityEntries = () =>
	useMutation({
		mutationFn: async ({ userId, ids }: { userId: string; ids: string[] }) => {
			const { orm } = await getDb();
			return await orm.activityEntry
				.where({ userId, systemGenerated: false })
				.where((entry) => entry.id.in(ids))
				.deleteAll();
		},
		onSuccess: (_deleted, { userId }) => invalidateKeys(activityEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to delete activity entries:', error);
		}
	});
