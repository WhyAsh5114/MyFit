import { afterNavigate, goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
import { useSaveGoal } from '#lib/features/food-diary/goal/mutations/save.js';
import type { GoalChanges } from '#lib/features/food-diary/goal/schema.js';
import type { GoalPart } from './goal-parts.js';

/**
 * Saves one part of the goal and lands on the overview, which highlights it. Coming from the
 * overview, that is a step back; otherwise the overview takes this page's place. Either way, Back
 * never returns to a form already saved.
 */
export function useSavePart(part: GoalPart) {
	const overview = resolve('food-diary/goal');
	const saveGoal = useSaveGoal();
	let fromOverview = false;
	let leaving = $state(false);

	// On a page opened directly, `from` is there but its `url` is null, whatever its type says.
	afterNavigate(({ from }) => (fromOverview = from?.url?.pathname === overview));

	return {
		/** True until the page is gone, so a second tap on Save does nothing. */
		get isPending() {
			return saveGoal.isPending || leaving;
		},
		async save(userId: string, changes: GoalChanges) {
			await saveGoal.mutateAsync({ changes, userId });
			leaving = true;
			markRecentChange(part);
			if (fromOverview) history.back();
			else await goto(overview, { replaceState: true });
		}
	};
}
