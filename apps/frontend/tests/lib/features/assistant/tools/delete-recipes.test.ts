import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import {
	findRecipesToDelete,
	summarizeDeletedRecipe
} from '#lib/features/assistant/tools/delete-recipes.js';
import { findRecipeToLog } from '#lib/features/assistant/tools/log-recipe.js';
import { saveRecipe } from '#lib/features/food-diary/recipe/save-recipe.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

beforeEach(async () => {
	db = await freshDb(userId);
	await db.transaction(['recipe', 'recipeIngredient'], async (tx) => {
		await saveRecipe(tx, userId, {
			id: 'r1',
			name: 'Bulk shake',
			ingredients: [
				{
					id: 'i1',
					productName: 'Whole milk',
					brands: null,
					quantityG: 300,
					preferredUnit: 'g',
					servingQuantity: null,
					servingSize: null,
					energyKcal_100g: 60,
					carbohydratesG_100g: 5,
					fatG_100g: 3.3,
					proteinsG_100g: 3.2
				},
				{
					id: 'i2',
					productName: 'Rolled oats',
					brands: null,
					quantityG: 100,
					preferredUnit: 'g',
					servingQuantity: null,
					servingSize: null,
					energyKcal_100g: 380,
					carbohydratesG_100g: 66,
					fatG_100g: 7,
					proteinsG_100g: 13
				}
			]
		});
	});
});

describe('findRecipesToDelete', () => {
	it('reads matching recipes with foods heaviest first and lists missing ids', async () => {
		const { recipes, notFound } = await findRecipesToDelete(userId, ['r1', 'gone']);
		expect(recipes).toEqual([
			{
				id: 'r1',
				name: 'Bulk shake',
				foods: ['Rolled oats', 'Whole milk'],
				kcal: 560
			}
		]);
		expect(notFound).toEqual(['gone']);
		expect(summarizeDeletedRecipe(recipes[0])).toEqual({ name: 'Bulk shake', kcal: 560 });
	});
});

describe('findRecipeToLog', () => {
	it('returns the recipe with ingredients heaviest first, or null when missing', async () => {
		const found = await findRecipeToLog(userId, 'r1');
		expect(found?.name).toBe('Bulk shake');
		expect(found?.ingredients.map((i) => i.productName)).toEqual(['Rolled oats', 'Whole milk']);
		expect(await findRecipeToLog(userId, 'gone')).toBeNull();
	});
});
