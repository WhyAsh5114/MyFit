import { createMutation, useQueryClient } from '@tanstack/svelte-query';
import { Health } from '@capgo/capacitor-health';
import { capacitorHealthKeys } from '../keys.js';

/** Asks the user to let MyFit read steps, then reads the access and the steps again. */
export const useRequestStepsAccess = () => {
	const queryClient = useQueryClient();
	return createMutation(() => ({
		mutationFn: async () => {
			await Health.requestAuthorization({ read: ['steps'] });
		},
		onSettled: () => {
			// Not awaited: after a refusal the steps can't be read, and the button would wait for that.
			void queryClient.invalidateQueries({ queryKey: capacitorHealthKeys.steps() });
		}
	}));
};
