import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import type { ActivityFormSchema } from '../model/schema.js';
import { activityEntryKeys } from '../keys.js';

export type ActivityEntryChanges = Partial<ActivityFormSchema> & { performedAt?: Date };

/**
 * Changes several activities a user logged in one write, all or none, and resolves to the ones it
 * changed. An entry another write removed first is skipped.
 */
export const useUpdateActivityEntries = () =>
	useMutation({
		mutationFn: async ({
			userId,
			changes
		}: {
			userId: string;
			changes: { id: string; data: ActivityEntryChanges }[];
		}) => {
			const db = await getDb();
			return await db.transaction(['activityEntry'], async (tx) => {
				const updated = [];
				for (const { id, data } of changes) {
					const entry = await tx.activityEntry
						.where({ id, userId, systemGenerated: false })
						.update(data);
					if (entry) updated.push(entry);
				}
				return updated;
			});
		},
		onSuccess: (_updated, { userId }) => invalidateKeys(activityEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to update activity entries:', error);
		}
	});
