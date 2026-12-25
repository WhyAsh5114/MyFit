import { describe, expect, it } from 'vitest';
import {
	databaseFoodDetail,
	foodDetail,
	type FoodDetailEntry
} from '#lib/components/food/food-detail.js';

const entry = (extra: Partial<FoodDetailEntry> = {}): FoodDetailEntry => ({
	brands: null,
	energyKcal_100g: 200,
	quantityG: 50,
	preferredUnit: 'g',
	servingQuantity: null,
	servingSize: null,
	...extra
});

// A number never wraps away from its unit.
const NBSP = ' ';

describe('foodDetail', () => {
	it('puts kcal and the amount before the brand, so a long brand never hides them', () => {
		expect(foodDetail(entry({ brands: 'Nestlé, Nestlé India, Maggi' }))).toBe(
			`100${NBSP}kcal · 50${NBSP}g · Nestlé, Nestlé India, Maggi`
		);
	});

	it('leaves out a missing brand', () => {
		expect(foodDetail(entry())).toBe(`100${NBSP}kcal · 50${NBSP}g`);
	});

	it('separates thousands', () => {
		expect(foodDetail(entry({ energyKcal_100g: 58, quantityG: 2500 }))).toBe(
			`1,450${NBSP}kcal · 2,500${NBSP}g`
		);
	});

	it('keeps one decimal for amounts under 10 g, so 0.5 g is not shown as 1 g', () => {
		expect(foodDetail(entry({ energyKcal_100g: 884, quantityG: 0.5 }))).toBe(
			`4${NBSP}kcal · 0.5${NBSP}g`
		);
	});

	it('shows servings when that was the preferred unit', () => {
		expect(
			foodDetail(
				entry({
					quantityG: 90,
					preferredUnit: 'serving',
					servingQuantity: 30,
					servingSize: 'slice'
				})
			)
		).toBe(`180${NBSP}kcal · 3 × slice`);
	});

	it('says "serving" when the serving has a weight but no name', () => {
		const servings = { quantityG: 90, preferredUnit: 'serving', servingQuantity: 30 } as const;
		expect(foodDetail(entry({ ...servings, servingSize: null }))).toBe(
			`180${NBSP}kcal · 3 × serving`
		);
		expect(foodDetail(entry({ ...servings, servingSize: '' }))).toBe(
			`180${NBSP}kcal · 3 × serving`
		);
	});

	it('falls back to grams when the serving is unknown', () => {
		expect(foodDetail(entry({ preferredUnit: 'serving' }))).toBe(`100${NBSP}kcal · 50${NBSP}g`);
	});
});

describe('databaseFoodDetail', () => {
	const food = { brands: 'Acme', energyKcal_100g: 588, servingQuantity: 16, servingSize: '1 tbsp' };

	it('gives kcal for one serving when the food has one', () => {
		expect(databaseFoodDetail(food)).toBe(`94${NBSP}kcal · 1 tbsp · Acme`);
	});

	it('says "serving" when the serving has a weight but no name', () => {
		expect(databaseFoodDetail({ ...food, servingSize: null })).toBe(
			`94${NBSP}kcal · serving · Acme`
		);
	});

	it('gives kcal per 100 g when the food has no serving', () => {
		expect(databaseFoodDetail({ ...food, servingQuantity: null, servingSize: null })).toBe(
			`588${NBSP}kcal · 100${NBSP}g · Acme`
		);
	});
});
