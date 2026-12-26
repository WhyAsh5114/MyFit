import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import type { RecipeFormSchema } from '../model/schema.js';
import { recipeKeys } from '../keys.js';
import { saveRecipe } from '../save-recipe.js';

/** Creates or updates a recipe with its foods in one write, then reloads the pages. */
export const useSaveRecipe = () =>
	useMutation({
		mutationFn: async ({ recipe, userId }: { recipe: RecipeFormSchema; userId: string }) => {
			const db = await getDb();
			return await db.transaction(['recipe', 'recipeIngredient'], (tx) =>
				saveRecipe(tx, userId, recipe)
			);
		},
		onSuccess: ({ userId }) => invalidateKeys(recipeKeys.byUser(userId))
	});
