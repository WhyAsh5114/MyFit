import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { heaviestFirst } from '../../_common/food-order.js';
import { recipeKeys } from '../keys.js';

/** One of a user's recipes with its foods heaviest first, or `null` when it no longer exists. */
export const getRecipeById = defineReader({
	keys: ({ userId, id }: { userId: string; id: string }) => [recipeKeys.byId(userId, id)],
	read: async ({ userId, id }) => {
		const { orm } = await getDb();
		const recipe = await orm.recipe.where({ id, userId }).include('ingredients').first();
		if (!recipe) return null;
		return { ...recipe, ingredients: recipe.ingredients.toSorted(heaviestFirst) };
	}
});
