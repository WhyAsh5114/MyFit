import type { IdbOrmTransaction } from '@prisma-idb/client-idb/client';
import type { Contract } from '@myfit/shared/client';
import type { RecipeFormSchema } from './model/schema.js';
import { ingredientToRow } from './model/mapper.js';

type Tx = IdbOrmTransaction<Contract, 'recipe' | 'recipeIngredient'>;

/**
 * Creates the recipe, or makes the stored one match it. Ingredients are matched by `id`: a kept one
 * is updated in place, a removed one deleted and a new one created, so a small edit is a small sync.
 * A recipe id that belongs to another user is refused.
 *
 * Run it in a transaction over the `recipe` and `recipeIngredient` stores.
 */
export async function saveRecipe(tx: Tx, userId: string, recipe: RecipeFormSchema) {
	const existing = await tx.recipe.where({ id: recipe.id }).first();
	if (existing && existing.userId !== userId) throw new Error(`Recipe ${recipe.id} not found`);

	if (existing) {
		await tx.recipe.where({ id: recipe.id }).update({ name: recipe.name });
	} else {
		await tx.recipe.create({ id: recipe.id, name: recipe.name, description: null, userId });
	}

	const stored = await tx.recipeIngredient.where({ recipeId: recipe.id }).all();
	const storedIds = new Set(stored.map((ingredient) => ingredient.id));
	const keptIds = new Set(recipe.ingredients.map((ingredient) => ingredient.id));
	const removedIds = [...storedIds].filter((id) => !keptIds.has(id));

	if (removedIds.length > 0) {
		await tx.recipeIngredient.where((ingredient) => ingredient.id.in(removedIds)).deleteAll();
	}
	for (const { id, ...fields } of recipe.ingredients) {
		if (storedIds.has(id)) await tx.recipeIngredient.where({ id }).update(fields);
	}
	const added = recipe.ingredients.filter((ingredient) => !storedIds.has(ingredient.id));
	if (added.length > 0) {
		await tx.recipeIngredient.createAll(
			added.map((ingredient) => ingredientToRow(ingredient, recipe.id))
		);
	}
	return { userId, id: recipe.id };
}
