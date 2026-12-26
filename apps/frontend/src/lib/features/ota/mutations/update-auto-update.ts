import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { userKeys } from '#lib/features/user/keys.js';

/** Updates the OTA preference and reloads the pages that show it. */
export const useUpdateAutoUpdate = () =>
	useMutation({
		mutationFn: async ({ userId, autoUpdate }: { userId: string; autoUpdate: boolean }) => {
			const { orm } = await getDb();
			await orm.user.where({ id: userId }).update({ autoUpdate });
		},

		onSuccess: (_data, { userId }) => invalidateKeys(userKeys.byUser(userId))
	});
