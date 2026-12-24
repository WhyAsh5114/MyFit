import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { localDay } from '../../_common/day-bounds.js';
import { activityEntryKeys } from '../keys.js';

export const useDeleteActivityEntry = () =>
	useMutation({
		// Resolves to nothing when another write removed the entry since the page was loaded.
		mutationFn: async ({ userId, id }: { userId: string; id: string }) => {
			const { orm } = await getDb();
			const [entry] = await orm.activityEntry.where({ id, userId }).deleteAll();
			return entry;
		},

		// Reloads the entry's day, not its own page: that one would flash "not found" while the
		// caller navigates away.
		onSuccess: (entry, { userId }) => {
			if (!entry) {
				toast.error(m['foodDiary.activityNotFound']());
				return invalidateKeys(activityEntryKeys.byUser(userId));
			}
			return invalidateKeys(activityEntryKeys.byDate(userId, localDay(entry.performedAt)));
		},

		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to delete activity entry:', error);
		}
	});
