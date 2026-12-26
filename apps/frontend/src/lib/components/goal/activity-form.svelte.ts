import { defaults, setError, superForm } from 'sveltekit-superforms';
import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
import { activitySchema, type Goal } from '#lib/features/food-diary/goal/schema.js';
import { m } from '#lib/paraglide/messages.js';
import type { HealthStatus } from './health-access.svelte';

/**
 * The Activity part of the goal as a form, for `ActivityFields`. `onRejected` runs instead of `save`
 * when the choice can't be saved.
 */
export function useActivityForm(
	saved: Goal['activity'],
	save: (activity: Goal['activity']) => Promise<void>,
	onRejected?: () => void
) {
	/** Whether the phone's Health data can be read. Unknown until that option is chosen. */
	let health = $state<HealthStatus>();

	const form = superForm(defaults(saved, zod4(activitySchema)), {
		SPA: true,
		validators: zod4Client(activitySchema),
		resetForm: false,
		onUpdate: async ({ form }) => {
			// Steps already chosen on another device stay; choosing them here needs Health on this one.
			if (
				form.valid &&
				form.data.adjustmentType === 'Dynamic' &&
				saved.adjustmentType !== 'Dynamic' &&
				health !== 'granted'
			) {
				const message =
					health === 'unavailable'
						? m['foodDiary.activityGoal.chooseAnother']()
						: m['foodDiary.activityGoal.healthNeeded']();
				setError(form, 'adjustmentType', message);
			}
			if (form.valid) await save(form.data);
			else onRejected?.();
		}
	});

	return {
		form,
		get health() {
			return health;
		},
		set health(status) {
			health = status;
		}
	};
}
