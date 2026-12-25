import { beforeEach, describe, expect, it } from 'vitest';
import { answerToolCall } from '#lib/features/assistant/tools/app-tools.js';
import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
import { saveRecipe } from '#lib/features/food-diary/recipe/save-recipe.js';
import { foodEntry, freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
const noNutrients = {
	energyKcal_100g: 100,
	carbohydratesG_100g: 0,
	fatG_100g: 0,
	proteinsG_100g: 0
};

beforeEach(async () => {
	const db = await freshDb(userId);
	await db.orm.foodEntry.create(foodEntry(userId, { id: 'food', eatenAt: new Date(2026, 9, 31) }));
	const run = activityFormToActivityEntry({ name: 'Run', calories: 320 }, new Date(), userId);
	await db.orm.activityEntry.create({ ...run, id: 'run' });
	await db.transaction(['recipe', 'recipeIngredient'], (tx) =>
		saveRecipe(tx, userId, {
			id: 'shake',
			name: 'Shake',
			ingredients: [
				{ id: 'milk', productName: 'Milk', quantityG: 100, preferredUnit: 'g', ...noNutrients }
			]
		})
	);
});

describe('a change to something the device has', () => {
	it('waits for the user, so there is no answer yet', async () => {
		expect(await answerToolCall(userId, 'deleteFoodEntries', { ids: ['food', 'gone'] })).toBeNull();
		expect(
			await answerToolCall(userId, 'updateFoodEntries', { edits: [{ id: 'food' }] })
		).toBeNull();
		expect(await answerToolCall(userId, 'deleteActivityEntries', { ids: ['run'] })).toBeNull();
		expect(
			await answerToolCall(userId, 'updateActivityEntries', { edits: [{ id: 'run' }] })
		).toBeNull();
		expect(await answerToolCall(userId, 'logRecipe', { recipeId: 'shake' })).toBeNull();
		expect(await answerToolCall(userId, 'updateRecipe', { id: 'shake' })).toBeNull();
		expect(await answerToolCall(userId, 'deleteRecipes', { ids: ['shake'] })).toBeNull();
	});
});

describe('a change to something the device does not have', () => {
	it('is answered at once, naming what was not found', async () => {
		const notFound = ['gone'];
		const nothingDeleted = { deleted: [], cancelled: false, notFound };
		const nothingUpdated = { updated: [], cancelled: false, notFound };
		expect(await answerToolCall(userId, 'deleteFoodEntries', { ids: ['gone'] })).toEqual(
			nothingDeleted
		);
		expect(await answerToolCall(userId, 'updateFoodEntries', { edits: [{ id: 'gone' }] })).toEqual(
			nothingUpdated
		);
		expect(await answerToolCall(userId, 'deleteActivityEntries', { ids: ['gone'] })).toEqual(
			nothingDeleted
		);
		expect(
			await answerToolCall(userId, 'updateActivityEntries', { edits: [{ id: 'gone' }] })
		).toEqual(nothingUpdated);
		expect(await answerToolCall(userId, 'deleteRecipes', { ids: ['gone'] })).toEqual(
			nothingDeleted
		);
		expect(await answerToolCall(userId, 'logRecipe', { recipeId: 'gone' })).toMatchObject({
			logged: false,
			cancelled: false,
			notFound: true
		});
		expect(await answerToolCall(userId, 'updateRecipe', { id: 'gone' })).toEqual({
			updated: false,
			cancelled: false,
			notFound: true,
			notFoundIngredients: [],
			recipe: null
		});
	});
});

describe('a read', () => {
	it('is answered from the device', async () => {
		expect(await answerToolCall(userId, 'readRecipes', {})).toMatchObject({
			recipes: [{ id: 'shake', name: 'Shake' }]
		});
	});
});

describe('something new', () => {
	it('always waits for the user', async () => {
		expect(
			await answerToolCall(userId, 'createActivityEntry', { name: 'Run', calories: 320 })
		).toBeNull();
	});
});
