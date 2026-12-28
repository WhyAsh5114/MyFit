import { createMutation } from '@tanstack/svelte-query';
import { Health } from '@capgo/capacitor-health';

/** Asks the user to let MyFit read steps, and gives whether it may. */
export const useRequestStepsAccess = () =>
	createMutation(() => ({
		mutationFn: async () => {
			const { readAuthorized } = await Health.requestAuthorization({ read: ['steps'] });
			return readAuthorized.includes('steps');
		}
	}));
