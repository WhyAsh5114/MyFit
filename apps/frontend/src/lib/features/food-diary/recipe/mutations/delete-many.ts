import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { foodEntryKeys } from '../../food-entry/keys.js';
import { recipeKeys } from '../keys.js';
import { deleteRecipe } from '../delete-recipe.js';

/**
 * Deletes several of a user's recipes and their foods in one transaction, keeping the diary
 * entries logged from them. A recipe removed by another write first is skipped.
 */
export const useDeleteRecipes = () =>
	useMutation({
		mutationFn: async ({ userId, ids }: { userId: string; ids: string[] }) => {
			const db = await getDb();
			return await db.transaction(['recipe', 'recipeIngredient', 'foodEntry'], async (tx) => {
				const deleted = [];
				for (const id of new Set(ids)) {
					const removed = await deleteRecipe(tx, userId, id);
					if (removed) deleted.push(removed);
				}
				return deleted;
			});
		},
		onSuccess: (_deleted, { userId }) =>
			invalidateKeys(recipeKeys.list(userId), foodEntryKeys.byUser(userId)),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to delete recipes:', error);
		}
	});
