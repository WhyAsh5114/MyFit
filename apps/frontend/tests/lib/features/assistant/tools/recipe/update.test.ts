import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import {
	answerUpdateRecipe,
	planRecipeUpdate,
	summarizeRecipeUpdate
} from '#lib/features/assistant/tools/recipe/update.js';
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
			id: 'r1',
			name: 'Overnight oats',
			ingredients: [
				ing('i-oats', 'Rolled oats', 80, {
					energyKcal_100g: 380,
					carbohydratesG_100g: 66,
					fatG_100g: 7,
					proteinsG_100g: 13
				}),
				ing('i-yogurt', 'Greek yogurt', 170, {
					energyKcal_100g: 59,
					carbohydratesG_100g: 3.5,
					fatG_100g: 0.4,
					proteinsG_100g: 10
				}),
				ing('i-pb', 'Peanut butter', 15, {
					energyKcal_100g: 588,
					carbohydratesG_100g: 20,
					fatG_100g: 50,
					proteinsG_100g: 25
				})
			]
		});
		await saveRecipe(tx, userId, {
			id: 'r2',
			name: 'Protein shake',
			ingredients: [ing('i-w', 'Whey', 30)]
		});
	});
});

describe('planRecipeUpdate', () => {
	it('plans rename, add, update, remove, and keeps unchanged ingredients', async () => {
		const planned = await planRecipeUpdate(userId, {
			id: 'r1',
			name: 'High-protein oats',
			update: [{ id: 'i-oats', quantityG: 60 }],
			remove: ['i-pb'],
			add: [
				{
					name: 'Whey isolate',
					quantityG: 30,
					energyKcal_100g: 386,
					carbohydratesG_100g: 6.7,
					fatG_100g: 2,
					proteinsG_100g: 85
				}
			]
		});

		expect(planned.notFound).toBe(false);
		expect(planned.duplicateName).toBe(false);
		expect(planned.emptyIngredients).toBe(false);
		expect(planned.nameChanged).toBe(true);
		expect(planned.afterName).toBe('High-protein oats');
		expect(planned.added).toHaveLength(1);
		expect(planned.added[0]).toMatchObject({ name: 'Whey isolate', quantityG: 30, kcal: 116 });
		expect(planned.changed).toEqual([
			{
				id: 'i-oats',
				beforeName: 'Rolled oats',
				afterName: 'Rolled oats',
				beforeQuantityG: 80,
				afterQuantityG: 60,
				beforeKcal: 304,
				afterKcal: 228,
				nutritionChanged: false
			}
		]);
		expect(planned.removed).toEqual([
			{ id: 'i-pb', name: 'Peanut butter', quantityG: 15, kcal: 88 }
		]);
		expect(planned.unchanged).toEqual(['Greek yogurt']);
		expect(planned.nextRecipe?.ingredients.map((i) => i.productName)).toEqual([
			'Rolled oats',
			'Whey isolate',
			'Greek yogurt'
		]);

		expect(summarizeRecipeUpdate(planned)).toMatchObject({
			id: 'r1',
			name: 'High-protein oats',
			foods: ['Rolled oats', 'Whey isolate', 'Greek yogurt']
		});
	});

	it('flags a missing recipe', async () => {
		const planned = await planRecipeUpdate(userId, { id: 'missing', name: 'New' });
		expect(planned.notFound).toBe(true);
		expect(planned.nextRecipe).toBeNull();
	});

	it('flags a rename that clashes with another recipe', async () => {
		const planned = await planRecipeUpdate(userId, { id: 'r1', name: 'Protein shake' });
		expect(planned.duplicateName).toBe(true);
	});

	it('flags an edit that removes every ingredient', async () => {
		const planned = await planRecipeUpdate(userId, {
			id: 'r1',
			remove: ['i-oats', 'i-yogurt', 'i-pb']
		});
		expect(planned.emptyIngredients).toBe(true);
		expect(planned.nextRecipe).toBeNull();
	});

	it('lists the ingredients the recipe does not have, and still plans the rest', async () => {
		const planned = await planRecipeUpdate(userId, {
			id: 'r1',
			update: [
				{ id: 'i-oats', quantityG: 60 },
				{ id: 'gone', quantityG: 10 }
			],
			remove: ['i-w', 'gone']
		});
		expect(planned.notFoundIngredients).toEqual(['gone', 'i-w']);
		expect(planned.changed).toHaveLength(1);
		expect(planned.removed).toEqual([]);
	});
});

describe('answerUpdateRecipe', () => {
	it('answers at once when every ingredient it names is missing', async () => {
		expect(
			await answerUpdateRecipe(userId, { id: 'r1', update: [{ id: 'gone', quantityG: 10 }] })
		).toEqual({
			updated: false,
			cancelled: false,
			notFound: false,
			notFoundIngredients: ['gone'],
			recipe: null
		});
	});

	it('waits for the user when part of the edit can still be made', async () => {
		expect(
			await answerUpdateRecipe(userId, { id: 'r1', name: 'Oats', remove: ['gone'] })
		).toBeNull();
	});

	it('waits for the user when the edit only repeats what the recipe already has', async () => {
		expect(
			await answerUpdateRecipe(userId, { id: 'r1', update: [{ id: 'i-oats', quantityG: 80 }] })
		).toBeNull();
	});
});
