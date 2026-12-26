import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { userKeys } from '../keys.js';

/** Updates the profile name and reloads the pages that show it. */
export const useUpdateUserName = () =>
	useMutation({
		mutationFn: async ({ userId, name }: { userId: string; name: string }) => {
			const { orm } = await getDb();
			await orm.user.where({ id: userId }).update({ name: name.trim() });
		},

		onSuccess: (_data, { userId }) => invalidateKeys(userKeys.byUser(userId))
	});
