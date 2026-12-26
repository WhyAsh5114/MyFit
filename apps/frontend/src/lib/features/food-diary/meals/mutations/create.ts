import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import type { NewRow } from '@myfit/shared/client';
import { mealKeys } from '../keys.js';

export const useCreateMeal = () =>
	useMutation({
		mutationFn: async (data: NewRow<'Meal'>) => {
			const db = await getDb();
			return await db.orm.meal.create(data);
		},

		onSuccess: (data) => invalidateKeys(mealKeys.byUser(data.userId))
	});
