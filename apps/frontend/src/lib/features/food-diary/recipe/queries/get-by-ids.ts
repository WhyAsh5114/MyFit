import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { heaviestFirst } from '../../_common/food-order.js';
import { byName } from '../sort.js';
import { recipeKeys } from '../keys.js';

type Args = { userId: string; ids: string[] };

/** The user's recipes with these ids, each with its foods heaviest first. Missing ids are left out. */
export const getRecipesByIds = defineReader({
	keys: ({ userId }: Args) => [recipeKeys.list(userId)],
	read: async ({ userId, ids }) => {
		const { orm } = await getDb();
		const recipes = await orm.recipe
			.where({ userId })
			.where((recipe) => recipe.id.in(ids))
			.include('ingredients')
			.all();
		return recipes
			.map((recipe) => ({ ...recipe, ingredients: recipe.ingredients.toSorted(heaviestFirst) }))
			.toSorted(byName);
	}
});
