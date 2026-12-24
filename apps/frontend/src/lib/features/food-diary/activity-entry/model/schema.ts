import z from 'zod';
import { formatNumber } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';
import { EMPTY_NUMBER } from '../../_common/empty-number.js';

/** Far above any day's burn. It keeps a typo inside the server's integer column. */
const MAX_CALORIES = 100_000;

export const activityFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, { error: () => m['validation.required']() }),
	calories: z
		.number({ error: () => m['validation.required']() })
		.int({ error: () => m['validation.wholeNumber']() })
		.positive({ error: () => m['validation.positive']() })
		.max(MAX_CALORIES, {
			error: () => m['validation.max']({ max: formatNumber(MAX_CALORIES) })
		})
		.default(EMPTY_NUMBER)
});

export type ActivityFormSchema = z.infer<typeof activityFormSchema>;
