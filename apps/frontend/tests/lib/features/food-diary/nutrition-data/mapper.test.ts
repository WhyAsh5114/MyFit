import { describe, expect, it } from 'vitest';
import type { NutritionData } from '@myfit/shared/nutrition';
import { foodEntryFormSchema } from '#lib/features/food-diary/food-entry/model/schema.js';
import { nutritionDataToFoodEntryFormData } from '#lib/features/food-diary/nutrition-data/model/mapper.js';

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

describe('nutritionDataToFoodEntryFormData', () => {
	it('starts at one serving when the food has one', () => {
		expect(nutritionDataToFoodEntryFormData(food)).toMatchObject({
			quantityG: 16,
			preferredUnit: 'serving'
		});
	});

	it('starts at 100 g when the serving weighs 0 g, so the form can open', () => {
		const data = nutritionDataToFoodEntryFormData({ ...food, servingQuantity: 0 });

		expect(foodEntryFormSchema.safeParse(data).success).toBe(true);
		expect(data).toMatchObject({ quantityG: 100, preferredUnit: 'g' });
	});
});
