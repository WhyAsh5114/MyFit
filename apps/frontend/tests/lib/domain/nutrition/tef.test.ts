import { describe, expect, it } from 'vitest';
import { calculateTef } from '#lib/domain/nutrition/tef.js';

describe('calculateTef', () => {
	it('sums macro-weighted TEF across food entries including alcohol', () => {
		// Entry 1 (200 g): 40 g protein (160 kcal * 25% = 40), 20 g carbs (80 kcal * 7.5% = 6),
		// 10 g fat (90 kcal * 1.5% = 1.35) -> 47.35 kcal.
		// Entry 2 (100 g): 14 g alcohol (98 kcal * 16% = 15.68 kcal).
		const tef = calculateTef([
			{
				quantityG: 200,
				energyKcal_100g: 165,
				proteinsG_100g: 20,
				carbohydratesG_100g: 10,
				fatG_100g: 5
			},
			{
				quantityG: 100,
				energyKcal_100g: 98,
				proteinsG_100g: 0,
				carbohydratesG_100g: 0,
				fatG_100g: 0,
				alcoholG_100g: 14
			}
		]);

		expect(tef.protein).toBeCloseTo(40);
		expect(tef.carbs).toBeCloseTo(6);
		expect(tef.fat).toBeCloseTo(1.35);
		expect(tef.alcohol).toBeCloseTo(15.68);
		expect(tef.other).toBe(0);
		expect(tef.total).toBeCloseTo(63.03);
	});

	it('uses the 10% fallback when an entry has calories but no macros', () => {
		const tef = calculateTef([
			{
				quantityG: 100,
				energyKcal_100g: 250,
				proteinsG_100g: 0,
				carbohydratesG_100g: 0,
				fatG_100g: 0
			}
		]);

		expect(tef.other).toBeCloseTo(25);
		expect(tef.total).toBeCloseTo(25);
	});

	it('caps a malformed entry at 30% of its label calories while keeping components proportional', () => {
		// Label says 100 kcal, but macros claim 80 g protein (320 kcal -> 80 kcal TEF). Cap is 30 kcal.
		const tef = calculateTef([
			{
				quantityG: 100,
				energyKcal_100g: 100,
				proteinsG_100g: 80,
				carbohydratesG_100g: 0,
				fatG_100g: 0
			}
		]);

		expect(tef.total).toBeCloseTo(30);
		expect(tef.protein).toBeCloseTo(30);
	});

	it('ignores entries with zero or negative quantity', () => {
		expect(
			calculateTef([
				{
					quantityG: 0,
					energyKcal_100g: 200,
					proteinsG_100g: 20,
					carbohydratesG_100g: 20,
					fatG_100g: 5
				}
			])
		).toEqual({ total: 0, carbs: 0, fat: 0, protein: 0, alcohol: 0, other: 0 });
	});
});
