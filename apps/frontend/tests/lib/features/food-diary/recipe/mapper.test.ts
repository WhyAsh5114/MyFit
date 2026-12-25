import { describe, expect, it } from 'vitest';
import type { Row } from '@myfit/shared/client';
import type { NutritionData } from '@myfit/shared/nutrition';
import {
	nutritionDataToIngredient,
	recipeToFoodEntries
} from '#lib/features/food-diary/recipe/model/mapper.js';

const banana = {
	id: 'i1',
	recipeId: 'r1',
	productName: 'Banana',
	brands: null,
	quantityG: 120,
	preferredUnit: 'serving',
	servingQuantity: 120,
	servingSize: '1 medium',
	energyKcal_100g: 89,
	carbohydratesG_100g: 23,
	fatG_100g: 0.3,
	proteinsG_100g: 1.1
} as Row<'RecipeIngredient'>;

describe('recipeToFoodEntries', () => {
	const eatenAt = new Date(2026, 11, 21, 8, 10);

	it('makes one entry per food at the given time and meal, without the recipe link', () => {
		const [entry] = recipeToFoodEntries([banana], { eatenAt, mealId: 'm1', portions: 1 });

		expect(entry).toMatchObject({ productName: 'Banana', quantityG: 120, eatenAt, mealId: 'm1' });
		expect(entry).not.toHaveProperty('id');
		expect(entry).not.toHaveProperty('recipeId');
	});

	it('scales every amount by the portions', () => {
		const entries = recipeToFoodEntries([banana, { ...banana, id: 'i2', quantityG: 60 }], {
			eatenAt,
			mealId: null,
			portions: 1.5
		});

		expect(entries.map((entry) => entry.quantityG)).toEqual([180, 90]);
	});
});

describe('nutritionDataToIngredient', () => {
	const food = {
		id: 'f1',
		code: '123',
		productName: 'Peanut butter',
		brands: 'Acme',
		energyKcal_100g: 588,
		carbohydratesG_100g: 20,
		fatG_100g: 50,
		proteinsG_100g: 25,
		servingSize: '1 tbsp',
		servingQuantity: 16
	} as NutritionData;

	it('starts at one serving when the food has one', () => {
		expect(nutritionDataToIngredient(food)).toMatchObject({
			quantityG: 16,
			preferredUnit: 'serving'
		});
	});

	it('starts at 100 g when the food has no serving', () => {
		expect(
			nutritionDataToIngredient({ ...food, servingSize: null, servingQuantity: null })
		).toMatchObject({ quantityG: 100, preferredUnit: 'g' });
	});

	it('starts at 100 g when the serving weighs 0 g', () => {
		expect(nutritionDataToIngredient({ ...food, servingQuantity: 0 })).toMatchObject({
			quantityG: 100,
			preferredUnit: 'g'
		});
	});
});
