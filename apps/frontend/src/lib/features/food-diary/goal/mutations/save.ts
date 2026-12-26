import { useMutation } from '#lib/data/mutation.svelte.js';
import { getDb } from '#lib/clients/idb-client.js';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';
import { invalidateKeys } from '#lib/data/dependencies.js';
import { activityPreferencesKeys } from '../../activity-preferences/keys.js';
import { macroMetricsKeys } from '../../macro-metrics/keys.js';
import { macroTargetsKeys } from '../../macro-targets/keys.js';
import type { GoalChanges } from '../schema.js';
import { saveGoal } from '../save-goal.js';

/** Saves the parts of the goal that changed in one write, then reloads the pages. */
export const useSaveGoal = () =>
	useMutation({
		mutationFn: async ({ changes, userId }: { changes: GoalChanges; userId: string }) => {
			const db = await getDb();
			await db.transaction(['macroMetrics', 'activityPreferences', 'macroTargets'], (tx) =>
				saveGoal(tx, userId, changes)
			);
			return { userId };
		},
		onSuccess: ({ userId }) =>
			invalidateKeys(
				macroMetricsKeys.byUser(userId),
				activityPreferencesKeys.byUser(userId),
				macroTargetsKeys.byUser(userId)
			),
		onError: (error) => {
			toast.error(m['unknownErrorOccurred']());
			console.error('Failed to save goal:', error);
		}
	});
