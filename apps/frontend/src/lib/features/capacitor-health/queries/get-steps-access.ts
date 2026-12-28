import { createQuery } from '@tanstack/svelte-query';
import { Health } from '@capgo/capacitor-health';
import { hasHealth } from '../has-health.js';
import { capacitorHealthKeys } from '../keys.js';

/** Whether MyFit may read steps on this device. */
export const useStepsAccess = () =>
	createQuery(() => ({
		queryKey: capacitorHealthKeys.stepsAccess(),
		queryFn: async () => {
			const { readAuthorized } = await Health.checkAuthorization({ read: ['steps'] });
			return readAuthorized.includes('steps');
		},
		// It can be changed in the health app at any time, so each visit checks again.
		staleTime: 0,
		// It fails when the phone has no health app, which asking again doesn't change.
		retry: false,
		enabled: hasHealth()
	}));
