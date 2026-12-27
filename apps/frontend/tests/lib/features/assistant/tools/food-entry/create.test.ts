import { describe, expect, it } from 'vitest';
import { findMealByName } from '#lib/features/assistant/tools/_common/find-meal.js';
import { foodInputToFormData } from '#lib/features/assistant/tools/food-entry/create.js';

describe('createFoodEntry', () => {
	it('logs the meal and time from the card, not the ones the model wrote', () => {
		const eatenAt = new Date('2026-05-01T08:30:00');
		const entry = foodInputToFormData(
			{
				name: 'Greek yogurt',
				meal: 'Lunch',
				eatenAt: '2026-05-01T13:00',
				quantityG: 150,
				energyKcal_100g: 65,
				carbohydratesG_100g: 4,
				fatG_100g: 0.4,
				proteinsG_100g: 10,
				sugarsG_100g: 3
			},
			{ mealId: 'breakfast', eatenAt }
		);
		expect(entry).toEqual({
			productName: 'Greek yogurt',
			brands: null,
			mealId: 'breakfast',
			eatenAt,
			quantityG: 150,
			servingSize: null,
			servingQuantity: null,
			preferredUnit: 'g',
			energyKcal_100g: 65,
			carbohydratesG_100g: 4,
			fatG_100g: 0.4,
			proteinsG_100g: 10,
			sugarsG_100g: 3
		});
	});

	it('finds the meal the model named however it wrote the name', () => {
		const meals = [{ name: 'Breakfast' }, { name: 'Lunch' }];
		expect(findMealByName(meals, ' lunch ')).toBe(meals[1]);
		expect(findMealByName(meals, 'Brunch')).toBeUndefined();
		expect(findMealByName(meals, undefined)).toBeUndefined();
	});
});
