import { describe, expect, it } from 'vitest';
import { byName, heaviestFirst } from '#lib/features/food-diary/recipe/sort.js';

const food = (productName: string, energyKcal_100g: number, quantityG: number) => ({
	productName,
	energyKcal_100g,
	carbohydratesG_100g: 0,
	fatG_100g: 0,
	proteinsG_100g: 0,
	quantityG
});

describe('heaviestFirst', () => {
	it('puts the food that adds the most calories first, whatever its kcal per 100 g', () => {
		const butter = food('Butter', 717, 10); // 72 kcal
		const oats = food('Rolled oats', 370, 60); // 222 kcal
		const milk = food('Whole milk', 61, 200); // 122 kcal
		expect([butter, oats, milk].toSorted(heaviestFirst).map((f) => f.productName)).toEqual([
			'Rolled oats',
			'Whole milk',
			'Butter'
		]);
	});

	it('orders foods with equal calories by name, ignoring case and accents', () => {
		const items = [food('crème', 100, 100), food('Apple', 50, 200), food('banana', 200, 50)];
		expect(items.toSorted(heaviestFirst).map((f) => f.productName)).toEqual([
			'Apple',
			'banana',
			'crème'
		]);
	});
});

describe('byName', () => {
	it('orders recipes by name, ignoring case and accents', () => {
		const names = ['Éclair', 'apple pie', 'Banana bread'].map((name) => ({ name }));
		expect(names.toSorted(byName).map((r) => r.name)).toEqual([
			'apple pie',
			'Banana bread',
			'Éclair'
		]);
	});
});
