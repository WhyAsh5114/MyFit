import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { foodEntryKeys } from '../../food-entry/keys.js';
import { recipeKeys } from '../keys.js';
import { deleteRecipe } from '../delete-recipe.js';

/**
 * Deletes a recipe and its foods, keeping the entries logged from it, and resolves to what it
 * deleted so the caller can offer an undo, or to `null` when another write removed it first.
 */
export const useDeleteRecipe = () =>
	useMutation({
		mutationFn: async ({ userId, id }: { userId: string; id: string }) => {
			const db = await getDb();
			return await db.transaction(['recipe', 'recipeIngredient', 'foodEntry'], (tx) =>
				deleteRecipe(tx, userId, id)
			);
		},
		// The lists, not the recipe's own page: that one would show "not found" while the caller
		// navigates away. The entries reload too, since the ranking of recipes reads them.
		onSuccess: (_deleted, { userId }) =>
			invalidateKeys(recipeKeys.list(userId), foodEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to delete recipe:', error);
		}
	});
