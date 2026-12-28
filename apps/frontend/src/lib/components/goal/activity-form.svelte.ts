import { spaForm } from '#lib/hooks/spa-form.js';
import { setError } from 'sveltekit-superforms';
import { activitySchema, type Goal } from '#lib/features/food-diary/goal/schema.js';
import { m } from '#lib/paraglide/messages.js';
import { hasHealth } from '#lib/features/capacitor-health/has-health.js';
import { useStepsAccess } from '#lib/features/capacitor-health/queries/get-steps-access.js';

export type HealthStatus = 'unavailable' | 'granted' | 'denied';

/**
 * The Activity part of the goal as a form, for `ActivityFields`. `onRejected` runs instead of `save`
 * when the choice can't be saved.
 */
export function useActivityForm(
	saved: Goal['activity'],
	save: (activity: Goal['activity']) => Promise<void>,
	onRejected?: () => void
) {
	const access = useStepsAccess();
	/** Whether the phone's steps can be read. Undefined while it is checked. */
	const health = $derived.by((): HealthStatus | undefined => {
		// The check fails on a phone without Health Connect.
		if (!hasHealth() || access.isError) return 'unavailable';
		if (access.data === undefined) return undefined;
		return access.data ? 'granted' : 'denied';
	});

	const form = spaForm(activitySchema, {
		initial: saved,
		onValid: async (activity, form) => {
			// Steps already chosen on another device stay; choosing them here needs Health on this one.
			if (
				activity.adjustmentType === 'Dynamic' &&
				saved.adjustmentType !== 'Dynamic' &&
				health !== 'granted'
			) {
				const message =
					health === 'unavailable'
						? m['foodDiary.activityGoal.chooseAnother']()
						: m['foodDiary.activityGoal.healthNeeded']();
				setError(form, 'adjustmentType', message);
				onRejected?.();
				return;
			}
			await save(activity);
		},
		onInvalid: onRejected
	});

	return {
		form,
		get health() {
			return health;
		}
	};
}
