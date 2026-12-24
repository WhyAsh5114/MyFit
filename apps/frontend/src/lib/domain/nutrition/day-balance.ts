import type { Row } from '@myfit/shared/client';
import { calculateDailyNutritionStats } from './stats.js';
import { calorieStatus, goalDirection, type NutritionStatus } from './status.js';
import type { TefFoodEntry } from './tef.js';

export type DayBalanceArgs = {
	metrics: Row<'MacroMetrics'> | null;
	weeklyCaloricChange: number;
	foodEntries: TefFoodEntry[];
	activityEntries: { calories: number }[];
	/** A finished day is judged. A day in progress only reports what is already certain. */
	finished: boolean;
};

export type DayBalance = {
	/** Calories left to the goal; negative once the day is over it. */
	left: number;
	status: NutritionStatus;
};

/**
 * Where a day stands against its calorie goal, judged as the Diary judges it. Null without the body
 * metrics a goal needs.
 */
export function dayBalance({
	metrics,
	weeklyCaloricChange,
	foodEntries,
	activityEntries,
	finished
}: DayBalanceArgs): DayBalance | null {
	if (!metrics) return null;
	const stats = calculateDailyNutritionStats({
		metrics,
		weeklyCaloricChange,
		foodEntries,
		activityEntries
	});
	if (!stats) return null;

	return {
		left: stats.caloriesRemaining,
		status: calorieStatus({
			consumed: stats.caloriesConsumed,
			target: stats.calorieGoal,
			goal: goalDirection(weeklyCaloricChange),
			finished
		})
	};
}
