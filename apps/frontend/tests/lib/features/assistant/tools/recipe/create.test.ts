import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { prepareRecipeToCreate } from '#lib/features/assistant/tools/recipe/create.js';
import { saveRecipe } from '#lib/features/food-diary/recipe/save-recipe.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

beforeEach(async () => {
	db = await freshDb(userId);
});

describe('prepareRecipeToCreate', () => {
	it('sorts proposed ingredients heaviest first and sets g as preferredUnit', async () => {
		const { recipe, duplicateName } = await prepareRecipeToCreate(userId, {
			name: '  Overnight oats  ',
			ingredients: [
				{
					name: 'Greek yogurt',
					quantityG: 150,
					energyKcal_100g: 60,
					carbohydratesG_100g: 4,
					fatG_100g: 0.4,
					proteinsG_100g: 10
				},
				{
					name: 'Rolled oats',
					quantityG: 80,
					energyKcal_100g: 380,
					carbohydratesG_100g: 66,
					fatG_100g: 7,
					proteinsG_100g: 13
				}
			]
		});

		expect(duplicateName).toBe(false);
		expect(recipe.name).toBe('Overnight oats');
		expect(recipe.ingredients.map((i) => i.productName)).toEqual(['Rolled oats', 'Greek yogurt']);
		expect(recipe.ingredients[0].preferredUnit).toBe('g');
	});

	it('flags a duplicate recipe name', async () => {
		await db.transaction(['recipe', 'recipeIngredient'], (tx) =>
			saveRecipe(tx, userId, {
				id: 'existing',
				name: 'Overnight oats',
				ingredients: [
					{
						id: 'i1',
						productName: 'Oats',
						brands: null,
						quantityG: 60,
						preferredUnit: 'g',
						servingQuantity: null,
						servingSize: null,
						energyKcal_100g: 380,
						carbohydratesG_100g: 66,
						fatG_100g: 7,
						proteinsG_100g: 13
					}
				]
			})
		);

		const { duplicateName } = await prepareRecipeToCreate(userId, {
			name: 'Overnight oats',
			ingredients: [
				{
					name: 'Rolled oats',
					quantityG: 80,
					energyKcal_100g: 380,
					carbohydratesG_100g: 66,
					fatG_100g: 7,
					proteinsG_100g: 13
				}
			]
		});

		expect(duplicateName).toBe(true);
	});
});
