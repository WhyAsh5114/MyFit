import type { Row } from '@myfit/shared/client';
import { calculateDailyNutritionStats, type DailyNutritionStats } from './stats.js';
import {
	calorieStatus,
	goalDirection,
	type GoalDirection,
	type NutritionStatus
} from './status.js';
import type { TefFoodEntry } from './tef.js';

export type Day = {
	macroMetrics: Row<'MacroMetrics'> | null;
	macroTargets: Pick<Row<'MacroTargets'>, 'weeklyCaloricChange'> | null;
	foodEntries: TefFoodEntry[];
	activityEntries: { calories: number }[];
	/** A finished day is judged. A day in progress only reports what is already certain. */
	finished: boolean;
};

export type DayVerdict = {
	/** Null without the body metrics a calorie goal needs. */
	stats: DailyNutritionStats | null;
	goal: GoalDirection;
	/** Neutral without a calorie goal. */
	status: NutritionStatus;
};

/** Where a day stands against its calorie goal. Every screen that judges a day asks here. */
export function judgeDay({
	macroMetrics,
	macroTargets,
	foodEntries,
	activityEntries,
	finished
}: Day): DayVerdict {
	const weeklyCaloricChange = macroTargets?.weeklyCaloricChange ?? 0;
	const goal = goalDirection(weeklyCaloricChange);
	const stats =
		macroMetrics &&
		calculateDailyNutritionStats({
			metrics: macroMetrics,
			weeklyCaloricChange,
			foodEntries,
			activityEntries
		});
	if (!stats) return { stats: null, goal, status: { kind: 'neutral' } };

	const { caloriesConsumed: consumed, calorieGoal: target } = stats;
	return { stats, goal, status: calorieStatus({ consumed, target, goal, finished }) };
}
