import type { IdbOrmTransaction } from '@prisma-idb/client-idb/client';
import type { Contract } from '@myfit/shared/client';
import type { RecipeFormSchema } from './model/schema.js';
import { saveRecipe } from './save-recipe.js';

type Tx = IdbOrmTransaction<Contract, 'recipe' | 'recipeIngredient' | 'foodEntry'>;

/**
 * Deletes a user's recipe, and returns what it deleted, or `null` when there is no such recipe.
 * The schema deletes its foods with it and unlinks the food entries logged from it, which stay in
 * the diary. What it returns is read in the same transaction, so an undo restores exactly that.
 *
 * Run it in a transaction over the `recipe`, `recipeIngredient` and `foodEntry` stores.
 */
export async function deleteRecipe(tx: Tx, userId: string, id: string) {
	const recipe = await tx.recipe.where({ id, userId }).first();
	if (!recipe) return null;
	const ingredients = await tx.recipeIngredient.where({ recipeId: id }).all();
	const entries = await tx.foodEntry.where({ userId, recipeId: id }).all();
	await tx.recipe.where({ id, userId }).deleteAll();
	return { ...recipe, ingredients, loggedEntryIds: entries.map((entry) => entry.id) };
}

/**
 * Undoes `deleteRecipe`: puts the recipe back with its id, and links again the entries that were
 * logged from it, so its place in the ranking comes back too. An entry deleted since is skipped.
 *
 * Run it in a transaction over the same stores.
 */
export async function restoreRecipe(
	tx: Tx,
	userId: string,
	recipe: RecipeFormSchema,
	loggedEntryIds: readonly string[]
) {
	const saved = await saveRecipe(tx, userId, recipe);
	if (loggedEntryIds.length > 0) {
		await tx.foodEntry
			.where({ userId })
			.where((entry) => entry.id.in([...loggedEntryIds]))
			.updateAll({ recipeId: recipe.id });
	}
	return saved;
}
