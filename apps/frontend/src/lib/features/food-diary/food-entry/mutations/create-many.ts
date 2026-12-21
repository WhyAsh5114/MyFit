import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import type { FoodEntryFormSchema } from '../model/schema.js';
import { foodEntryFormSchemaToFoodEntry } from '../model/mapper.js';
import { foodEntryKeys } from '../keys.js';

/**
 * Adds several food entries in one write, all or none: the foods of a recipe. Each entry is a food
 * entry like any other; `recipeId` only records where it came from, to rank recipes by use.
 */
export const useCreateFoodEntries = () =>
	useMutation({
		mutationFn: async ({
			entries,
			userId,
			recipeId
		}: {
			entries: FoodEntryFormSchema[];
			userId: string;
			recipeId: string;
		}) => {
			const { orm } = await getDb();
			return await orm.foodEntry.createAll(
				entries.map((entry) => foodEntryFormSchemaToFoodEntry(entry, userId, recipeId))
			);
		},
		// Waits for the pages to reload, so the caller returns to a diary that already has the entries.
		onSuccess: (_created, { userId }) => invalidateKeys(foodEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to create food entries:', error);
		}
	});
