import type { Row } from '@myfit/shared/client';
import { calculateBMR } from './bmr.js';
import { forQuantity } from './portion.js';
import { calculateTef, type TefBreakdown, type TefFoodEntry } from './tef.js';

type MetricsInput = Pick<
	Row<'MacroMetrics'>,
	'bodyweight' | 'bodyweightUnit' | 'height' | 'heightUnit' | 'age' | 'bodyFatPercentage' | 'gender'
>;

type CalculateDailyNutritionStatsArgs = {
	metrics: MetricsInput;
	weeklyCaloricChange: number;
	foodEntries?: TefFoodEntry[];
	activityEntries?: { calories: number }[];
};

export type DailyNutritionStats = {
	bmr: number;
	caloriesConsumed: number;
	caloriesBurned: number;
	dailyCaloricChange: number;
	tef: TefBreakdown;
	calorieGoal: number;
	caloriesRemaining: number;
};

export function calculateDailyNutritionStats(
	data: CalculateDailyNutritionStatsArgs
): DailyNutritionStats | null {
	const { metrics, weeklyCaloricChange, foodEntries = [], activityEntries = [] } = data;

	const bmr = calculateBMR(metrics);
	if (bmr === null) return null;

	const caloriesConsumed = foodEntries.reduce(
		(sum, entry) => sum + forQuantity(entry.energyKcal_100g, entry.quantityG),
		0
	);
	const caloriesBurned = activityEntries.reduce((sum, entry) => sum + entry.calories, 0);
	const dailyCaloricChange = weeklyCaloricChange / 7;
	const tef = calculateTef(foodEntries);

	const calorieGoal = Math.max(0, bmr + caloriesBurned + tef.total + dailyCaloricChange);
	const caloriesRemaining = calorieGoal - caloriesConsumed;

	return {
		bmr,
		caloriesConsumed,
		caloriesBurned,
		dailyCaloricChange,
		tef,
		calorieGoal,
		caloriesRemaining
	};
}
