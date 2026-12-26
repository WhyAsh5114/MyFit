import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
import type { Goal } from './schema.js';

/** The day this goal gives before food and logged activity, or null until the body is filled in. */
export const goalStats = ({ body, activity, weightChange }: Goal) =>
	body &&
	calculateDailyNutritionStats({
		metrics: body,
		weeklyCaloricChange: weightChange.weeklyCaloricChange,
		activityEntries: [
			{ calories: activity.adjustmentType === 'Static' ? (activity.staticCalories ?? 0) : 0 }
		]
	});
