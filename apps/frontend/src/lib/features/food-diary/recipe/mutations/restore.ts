import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { foodEntryKeys } from '../../food-entry/keys.js';
import type { RecipeFormSchema } from '../model/schema.js';
import { recipeKeys } from '../keys.js';
import { restoreRecipe } from '../delete-recipe.js';

/** Undoes a delete: the recipe comes back with its id and the entries logged from it. */
export const useRestoreRecipe = () =>
	useMutation({
		mutationFn: async ({
			recipe,
			loggedEntryIds,
			userId
		}: {
			recipe: RecipeFormSchema;
			loggedEntryIds: string[];
			userId: string;
		}) => {
			const db = await getDb();
			return await db.transaction(['recipe', 'recipeIngredient', 'foodEntry'], (tx) =>
				restoreRecipe(tx, userId, recipe, loggedEntryIds)
			);
		},
		onSuccess: ({ userId }) =>
			invalidateKeys(recipeKeys.byUser(userId), foodEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to restore recipe:', error);
		}
	});
