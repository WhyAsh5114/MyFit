import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import type { ActivityFormSchema } from '../model/schema.js';
import { activityEntryKeys } from '../keys.js';

type MutationProps = {
	data: ActivityFormSchema;
	userId: string;
	id: string;
};

/** Changes an activity's name and calories. It keeps its time, so an edit never moves it. */
export const useUpdateActivityEntry = () =>
	useMutation({
		mutationFn: async ({ data, userId, id }: MutationProps) => {
			const { orm } = await getDb();
			const updated = await orm.activityEntry.where({ id, userId }).update(data);
			if (!updated) throw new Error(`Activity entry ${id} not found`);
			return updated;
		},

		onSuccess: (data) => invalidateKeys(activityEntryKeys.byUser(data.userId)),

		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to update activity entry:', error);
		}
	});
