import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { saveRecipe } from '#lib/features/food-diary/recipe/save-recipe.js';
import { deleteRecipe, restoreRecipe } from '#lib/features/food-diary/recipe/delete-recipe.js';
import type { RecipeIngredientSchema } from '#lib/features/food-diary/recipe/model/schema.js';
import { foodEntry, freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

const ingredient = (
	id: string,
	productName: string,
	quantityG: number
): RecipeIngredientSchema => ({
	id,
	productName,
	brands: null,
	quantityG,
	preferredUnit: 'g',
	servingQuantity: null,
	servingSize: null,
	energyKcal_100g: 100,
	carbohydratesG_100g: 10,
	fatG_100g: 5,
	proteinsG_100g: 5
});

const save = (recipe: { id: string; name: string; ingredients: RecipeIngredientSchema[] }) =>
	db.transaction(['recipe', 'recipeIngredient'], (tx) => saveRecipe(tx, userId, recipe));
const remove = (id: string) =>
	db.transaction(['recipe', 'recipeIngredient', 'foodEntry'], (tx) => deleteRecipe(tx, userId, id));
const stored = async (id: string) => {
	const recipe = await db.orm.recipe.where({ id }).first();
	const ingredients = await db.orm.recipeIngredient.where({ recipeId: id }).all();
	return {
		name: recipe?.name,
		ingredients: ingredients
			.map(({ id, productName, quantityG }) => ({ id, productName, quantityG }))
			.toSorted((a, b) => a.id.localeCompare(b.id))
	};
};

beforeEach(async () => {
	db = await freshDb(userId);
});

describe('saveRecipe', () => {
	it('creates a recipe with its foods', async () => {
		await save({ id: 'r1', name: 'Oats', ingredients: [ingredient('i1', 'Rolled oats', 60)] });

		expect(await stored('r1')).toEqual({
			name: 'Oats',
			ingredients: [{ id: 'i1', productName: 'Rolled oats', quantityG: 60 }]
		});
	});

	it('updates kept foods in place, deletes removed ones and adds new ones', async () => {
		await save({
			id: 'r1',
			name: 'Oats',
			ingredients: [ingredient('i1', 'Rolled oats', 60), ingredient('i2', 'Milk', 200)]
		});

		await save({
			id: 'r1',
			name: 'Overnight oats',
			ingredients: [ingredient('i1', 'Rolled oats', 80), ingredient('i3', 'Banana', 120)]
		});

		expect(await stored('r1')).toEqual({
			name: 'Overnight oats',
			ingredients: [
				{ id: 'i1', productName: 'Rolled oats', quantityG: 80 },
				{ id: 'i3', productName: 'Banana', quantityG: 120 }
			]
		});
	});

	it('refuses a recipe id that belongs to another user', async () => {
		await db.withoutTracking((orm) =>
			orm.user.create({
				id: 'u2',
				name: 'n',
				email: 'e2@example.test',
				emailVerified: true,
				image: null,
				createdAt: new Date(),
				updatedAt: new Date(),
				isAnonymous: null
			})
		);
		await db.orm.recipe.create({ id: 'r1', name: 'Theirs', description: null, userId: 'u2' });

		await expect(save({ id: 'r1', name: 'Mine', ingredients: [] })).rejects.toThrow();
		expect((await stored('r1')).name).toBe('Theirs');
	});
});

describe('deleteRecipe', () => {
	it('deletes a recipe that entries were logged from, and keeps the entries', async () => {
		await save({ id: 'r1', name: 'Oats', ingredients: [ingredient('i1', 'Rolled oats', 60)] });
		await db.orm.foodEntry.create(
			foodEntry(userId, { id: 'e1', eatenAt: new Date(2026, 11, 21, 8), recipeId: 'r1' })
		);

		const deleted = await remove('r1');

		expect(deleted?.loggedEntryIds).toEqual(['e1']);
		expect(await db.orm.recipe.where({ id: 'r1' }).first()).toBeNull();
		expect(await db.orm.recipeIngredient.where({ recipeId: 'r1' }).all()).toEqual([]);
		expect((await db.orm.foodEntry.where({ id: 'e1' }).first())?.recipeId).toBeNull();
	});

	it('returns null for a recipe that is already gone', async () => {
		expect(await remove('missing')).toBeNull();
	});
});

describe('restoreRecipe', () => {
	it('brings the recipe back with its id and links its entries again', async () => {
		await save({ id: 'r1', name: 'Oats', ingredients: [ingredient('i1', 'Rolled oats', 60)] });
		await db.orm.foodEntry.create(
			foodEntry(userId, { id: 'e1', eatenAt: new Date(2026, 11, 21, 8), recipeId: 'r1' })
		);
		await remove('r1');

		await db.transaction(['recipe', 'recipeIngredient', 'foodEntry'], (tx) =>
			restoreRecipe(
				tx,
				userId,
				{ id: 'r1', name: 'Oats', ingredients: [ingredient('i1', 'Rolled oats', 60)] },
				['e1', 'deleted-since']
			)
		);

		expect(await stored('r1')).toEqual({
			name: 'Oats',
			ingredients: [{ id: 'i1', productName: 'Rolled oats', quantityG: 60 }]
		});
		expect((await db.orm.foodEntry.where({ id: 'e1' }).first())?.recipeId).toBe('r1');
	});
});
