import type { Row } from '@myfit/shared/client';
import { describe, expect, it } from 'vitest';
import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';

const metrics = {
	bodyweight: 80,
	bodyweightUnit: 'kg',
	height: 180,
	heightUnit: 'cm',
	age: 30,
	bodyFatPercentage: 15,
	gender: 'Male'
} as Row<'MacroMetrics'>;

describe('calculateDailyNutritionStats', () => {
	it('adds activity calories and realized TEF to the daily calorie goal', () => {
		// BMR ≈ 1,751.632, activity = 150, daily cut = -500.
		// Logged 150 g: 30 g P (30 kcal TEF) + 22.5 g C (6.75 kcal TEF) + 9 g F (1.215 kcal TEF) = 37.965.
		const stats = calculateDailyNutritionStats({
			metrics,
			weeklyCaloricChange: -3500,
			foodEntries: [
				{
					energyKcal_100g: 200,
					quantityG: 150,
					proteinsG_100g: 20,
					carbohydratesG_100g: 15,
					fatG_100g: 6
				}
			],
			activityEntries: [{ calories: 100 }, { calories: 50 }]
		});

		expect(stats).not.toBeNull();
		expect(stats!.caloriesConsumed).toBe(300);
		expect(stats!.caloriesBurned).toBe(150);
		expect(stats!.dailyCaloricChange).toBe(-500);
		expect(stats!.tef.total).toBeCloseTo(37.965);
		expect(stats!.calorieGoal).toBeCloseTo(stats!.bmr + 150 + 37.965 - 500);
		expect(stats!.caloriesRemaining).toBeCloseTo(stats!.calorieGoal - 300);
	});

	it('adds zero TEF when no food has been logged yet', () => {
		const stats = calculateDailyNutritionStats({ metrics, weeklyCaloricChange: 0 });

		expect(stats).not.toBeNull();
		expect(stats!.tef.total).toBe(0);
		expect(stats!.calorieGoal).toBeCloseTo(stats!.bmr);
		expect(stats!.caloriesRemaining).toBeCloseTo(stats!.bmr);
	});

	it('clamps the calorie goal at zero when the deficit exceeds expenditure', () => {
		const stats = calculateDailyNutritionStats({ metrics, weeklyCaloricChange: -21000 });

		expect(stats).not.toBeNull();
		expect(stats!.calorieGoal).toBe(0);
	});

	it('returns null when the body metrics are incomplete', () => {
		const incomplete = { ...metrics, age: NaN } as Row<'MacroMetrics'>;

		expect(
			calculateDailyNutritionStats({ metrics: incomplete, weeklyCaloricChange: 0 })
		).toBeNull();
	});
});
