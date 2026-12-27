import { getDb } from '#lib/clients/idb-client.js';
import { defineReader } from '#lib/data/dependencies.js';
import { heaviestFirst } from '../../_common/food-order.js';
import { byName } from '../sort.js';
import { recipeKeys } from '../keys.js';

/** A user's recipes by name, each with its foods heaviest first. */
export const getRecipes = defineReader({
	keys: (userId: string) => [recipeKeys.list(userId)],
	read: async (userId) => {
		const { orm } = await getDb();
		const recipes = await orm.recipe.where({ userId }).include('ingredients').all();
		return recipes
			.map((recipe) => ({ ...recipe, ingredients: recipe.ingredients.toSorted(heaviestFirst) }))
			.toSorted(byName);
	}
});
