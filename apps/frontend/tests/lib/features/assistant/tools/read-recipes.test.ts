import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { readRecipes } from '#lib/features/assistant/tools/read-recipes.js';
import { saveRecipe } from '#lib/features/food-diary/recipe/save-recipe.js';
import type { RecipeIngredientSchema } from '#lib/features/food-diary/recipe/model/schema.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

const ing = (
	id: string,
	productName: string,
	quantityG: number,
	overrides: Partial<RecipeIngredientSchema> = {}
): RecipeIngredientSchema => ({
	id,
	productName,
	brands: null,
	quantityG,
	preferredUnit: 'g',
	servingQuantity: null,
	servingSize: null,
	energyKcal_100g: 200,
	carbohydratesG_100g: 20,
	fatG_100g: 5,
	proteinsG_100g: 10,
	...overrides
});

beforeEach(async () => {
	db = await freshDb(userId);
	await db.transaction(['recipe', 'recipeIngredient'], async (tx) => {
		await saveRecipe(tx, userId, {
			id: 'r-oats',
			name: 'Overnight oats',
			ingredients: [
				ing('i-oats', 'Rolled oats', 80, {
					energyKcal_100g: 380,
					carbohydratesG_100g: 66,
					fatG_100g: 7,
					proteinsG_100g: 13,
					fiberG_100g: 10
				}),
				ing('i-yogurt', 'Greek yogurt', 150, {
					energyKcal_100g: 60,
					carbohydratesG_100g: 4,
					fatG_100g: 0.4,
					proteinsG_100g: 10
				})
			]
		});
		await saveRecipe(tx, userId, {
			id: 'r-shake',
			name: 'Protein shake',
			ingredients: [ing('i-whey', 'Whey isolate', 30, { energyKcal_100g: 380, proteinsG_100g: 85 })]
		});
	});
});

describe('readRecipes', () => {
	it('returns all recipes with scaled ingredient nutrients and totals', async () => {
		const { recipes } = await readRecipes(userId, {});
		expect(recipes.map((r) => r.name)).toEqual(['Overnight oats', 'Protein shake']);
		expect(recipes[0]).toMatchObject({
			id: 'r-oats',
			name: 'Overnight oats',
			totals: { kcal: 394, carbsG: 58.8, fatG: 6.2, proteinG: 25.4 }
		});
		expect(recipes[0].ingredients.map((i) => i.id)).toEqual(['i-oats', 'i-yogurt']);
		expect(recipes[0].ingredients[0].nutrients).toBeUndefined();
	});

	it('filters by recipe name or ingredient name', async () => {
		const byName = await readRecipes(userId, { query: 'shake' });
		expect(byName.recipes.map((r) => r.id)).toEqual(['r-shake']);

		const byIngredient = await readRecipes(userId, { query: 'yogurt' });
		expect(byIngredient.recipes.map((r) => r.id)).toEqual(['r-oats']);
	});

	it('includes scaled optional nutrients when detail is full', async () => {
		const { recipes } = await readRecipes(userId, { query: 'oats', detail: 'full' });
		expect(recipes[0].ingredients[0].nutrients).toEqual({ fiberG: 8 });
		expect(recipes[0].totals.nutrients).toEqual({ fiberG: 8 });
	});
});
