import { describe, expect, it } from 'vitest';
import type { FoodEntryWithMeal, Row } from '@myfit/shared/client';
import { buildDayShareSummary } from '#lib/domain/nutrition/share-summary.js';

const baseMetrics: Row<'MacroMetrics'> = {
	id: 'metrics-1',
	userId: 'user-1',
	effectiveFrom: new Date('2026-01-01'),
	bodyweight: 75,
	bodyweightUnit: 'kg',
	height: 180,
	heightUnit: 'cm',
	age: 26,
	gender: 'Male',
	bodyFatPercentage: 15
};

const baseTargets: Row<'MacroTargets'> = {
	id: 'targets-1',
	userId: 'user-1',
	effectiveFrom: new Date('2026-01-01'),
	quantifier: 'Absolute',
	carbsG: 200,
	fatG: 60,
	proteinG: 150,
	weeklyCaloricChange: 0
};

function foodEntry(overrides: Partial<FoodEntryWithMeal> = {}): FoodEntryWithMeal {
	return {
		id: 'entry-1',
		userId: 'user-1',
		mealId: 'meal-breakfast',
		recipeId: null,
		productName: 'Oats',
		brands: null,
		quantityG: 100,
		servingQuantity: null,
		servingSize: null,
		eatenAt: new Date('2026-12-22T08:00:00'),
		preferredUnit: 'g',
		energyKcal_100g: 400,
		carbohydratesG_100g: 60,
		fatG_100g: 8,
		proteinsG_100g: 20,
		fiberG_100g: 10,
		sugarsG_100g: null,
		polyolsG_100g: null,
		saturatedFatG_100g: 2,
		unsaturatedFatG_100g: null,
		monounsaturatedFatG_100g: null,
		polyunsaturatedFatG_100g: null,
		transFatG_100g: null,
		cholesterolMg_100g: null,
		saltG_100g: null,
		sodiumMg_100g: 300,
		alcoholG_100g: null,
		potassiumMg_100g: null,
		calciumMg_100g: null,
		ironMg_100g: null,
		magnesiumMg_100g: null,
		phosphorusMg_100g: null,
		zincMg_100g: null,
		copperMg_100g: null,
		manganeseMg_100g: null,
		caffeineMg_100g: null,
		vitaminAIU_100g: null,
		vitaminCMg_100g: 100,
		vitaminDIU_100g: null,
		vitaminEMg_100g: null,
		vitaminKMcg_100g: null,
		vitaminB1Mg_100g: null,
		vitaminB2Mg_100g: null,
		vitaminB6Mg_100g: null,
		vitaminB9Mcg_100g: null,
		folatesMcg_100g: null,
		vitaminB12Mcg_100g: null,
		meal: {
			id: 'meal-breakfast',
			userId: 'user-1',
			name: 'Breakfast',
			sortOrder: 0,
			active: true
		},
		...overrides
	};
}

describe('buildDayShareSummary', () => {
	it('keeps targets null and status neutral without body metrics', () => {
		const summary = buildDayShareSummary({
			foodEntries: [foodEntry()],
			activityEntries: [
				{
					id: 'act-1',
					name: 'Daily Steps',
					quantity: 8000,
					quantityUnit: 'steps',
					calories: 240,
					systemGenerated: true
				}
			],
			meals: [{ id: 'meal-breakfast', name: 'Breakfast' }],
			macroMetrics: null,
			macroTargets: null,
			finished: false
		});

		expect(summary.target).toBeNull();
		expect(summary.stats).toBeNull();
		expect(summary.status).toEqual({ kind: 'neutral' });
		expect(summary.proteinMet).toBe(false);
		expect(summary.caloriesBurned).toBe(240);
		expect(summary.microFloors).toEqual({ met: 0, total: 0 });
		expect(summary.microCeilingsPassed).toBe(0);
	});

	it('marks protein met at 95% of its target and counts micronutrient floors and ceilings', () => {
		const summary = buildDayShareSummary({
			foodEntries: [
				foodEntry({
					id: 'e1',
					quantityG: 100,
					energyKcal_100g: 1000,
					proteinsG_100g: 142.5, // exactly 95% of 150 g
					fiberG_100g: 30,
					vitaminCMg_100g: 95,
					sodiumMg_100g: 2500
				})
			],
			activityEntries: [],
			meals: [{ id: 'meal-breakfast', name: 'Breakfast' }],
			macroMetrics: baseMetrics,
			macroTargets: baseTargets,
			finished: false
		});

		expect(summary.proteinMet).toBe(true);
		expect(summary.microFloors.total).toBe(10);
		expect(summary.microFloors.met).toBe(2); // Fibre (30 g >= 14 g/1000 kcal) and Vitamin C (95 >= 90 mg)
		expect(summary.microCeilingsPassed).toBe(1); // Sodium > 2300 mg
	});

	it('does not mark protein met below 95%', () => {
		const summary = buildDayShareSummary({
			foodEntries: [foodEntry({ proteinsG_100g: 140 })],
			activityEntries: [],
			meals: [{ id: 'meal-breakfast', name: 'Breakfast' }],
			macroMetrics: baseMetrics,
			macroTargets: baseTargets,
			finished: false
		});

		expect(summary.proteinMet).toBe(false);
	});

	it('omits empty meals, groups ungrouped entries with null name, and computes macro shares', () => {
		const meals = [
			{ id: 'meal-breakfast', name: 'Breakfast' },
			{ id: 'meal-empty', name: 'Snack' },
			{ id: 'meal-lunch', name: 'Lunch' }
		];
		const lunchMeal = {
			id: 'meal-lunch',
			userId: 'user-1',
			name: 'Lunch',
			sortOrder: 2,
			active: true
		};
		const summary = buildDayShareSummary({
			foodEntries: [
				foodEntry({
					id: 'b1',
					energyKcal_100g: 400,
					carbohydratesG_100g: 50, // 200 kcal
					fatG_100g: 11.111, // ~100 kcal
					proteinsG_100g: 25 // 100 kcal
				}),
				foodEntry({
					id: 'l1',
					mealId: 'meal-lunch',
					meal: lunchMeal,
					energyKcal_100g: 600,
					carbohydratesG_100g: 75,
					fatG_100g: 0,
					proteinsG_100g: 75
				}),
				foodEntry({
					id: 'u1',
					mealId: null,
					meal: null,
					energyKcal_100g: 200,
					carbohydratesG_100g: 50,
					fatG_100g: 0,
					proteinsG_100g: 0
				})
			],
			activityEntries: [],
			meals,
			macroMetrics: baseMetrics,
			macroTargets: baseTargets,
			finished: true
		});

		expect(summary.mealShares.map((m) => m.name)).toEqual(['Breakfast', 'Lunch', null]);
		expect(summary.mealShares[0].percent).toBeCloseTo(400 / 1200, 4);
		expect(summary.mealShares[0].carbsShare).toBeCloseTo(0.5, 2);
		expect(summary.mealShares[0].fatShare).toBeCloseTo(0.25, 2);
		expect(summary.mealShares[0].proteinShare).toBeCloseTo(0.25, 2);
		expect(summary.mealShares[1].carbsShare).toBeCloseTo(0.5, 4);
		expect(summary.mealShares[1].proteinShare).toBeCloseTo(0.5, 4);
	});

	// The goal is about 1,725 kcal + 10% of what was eaten + the weekly change / 7.
	it.each([
		['a cut over its goal', -3500, 2000, false, { kind: 'off-target', direction: 'over' }],
		['a cut under its goal, still in progress', -3500, 1300, false, { kind: 'neutral' }],
		['a finished cut within its goal', -3500, 1300, true, { kind: 'on-target' }],
		['a finished day at maintenance', 0, 1900, true, { kind: 'on-target' }],
		[
			'a finished day far under maintenance',
			0,
			1000,
			true,
			{ direction: 'under', severity: 'far' }
		],
		['a bulk a little over, in progress', 2100, 2350, false, { kind: 'neutral' }],
		['a finished bulk a little over', 2100, 2350, true, { kind: 'on-target' }]
	])('judges %s', (_day, weeklyCaloricChange, kcal, finished, status) => {
		const summary = buildDayShareSummary({
			foodEntries: [
				foodEntry({
					energyKcal_100g: kcal,
					carbohydratesG_100g: 0,
					fatG_100g: 0,
					proteinsG_100g: 0
				})
			],
			activityEntries: [],
			meals: [],
			macroMetrics: baseMetrics,
			macroTargets: { ...baseTargets, weeklyCaloricChange },
			finished
		});

		expect(summary.status).toMatchObject(status);
	});
});
