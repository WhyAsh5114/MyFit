import { paceAdvice } from '#lib/domain/nutrition/pace-advice.js';
import type { Goal } from './schema.js';
import { goalStats } from './stats.js';

/** What guidelines say about this goal's weight change, or null when it is fine or has no body yet. */
export function goalPaceAdvice(goal: Goal) {
	const stats = goalStats(goal);
	if (!goal.body || !stats) return null;
	return paceAdvice({
		metrics: goal.body,
		weeklyCaloricChange: goal.weightChange.weeklyCaloricChange,
		calorieGoal: stats.calorieGoal
	});
}
