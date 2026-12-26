import { defineReader, noDepends } from '#lib/data/dependencies.js';
import { activityPreferencesKeys } from '../../activity-preferences/keys.js';
import { getActivityPreferences } from '../../activity-preferences/queries/get.js';
import { macroMetricsKeys } from '../../macro-metrics/keys.js';
import { getMacroMetrics } from '../../macro-metrics/queries/get.js';
import { macroTargetsKeys } from '../../macro-targets/keys.js';
import { getMacroTargets } from '../../macro-targets/queries/get.js';
import { toGoal } from '../save-goal.js';

/** A user's latest goal, put together from the three tables it is saved in. */
export const getGoal = defineReader({
	keys: (userId: string) => [
		macroTargetsKeys.byUser(userId),
		macroMetricsKeys.byUser(userId),
		activityPreferencesKeys.byUser(userId)
	],
	read: async (userId) => {
		// The keys above already cover these.
		const [macroTargets, macroMetrics, activityPreferences] = await Promise.all([
			getMacroTargets(noDepends, userId),
			getMacroMetrics(noDepends, userId),
			getActivityPreferences(noDepends, userId)
		]);
		return toGoal({ macroTargets, macroMetrics, activityPreferences });
	}
});
