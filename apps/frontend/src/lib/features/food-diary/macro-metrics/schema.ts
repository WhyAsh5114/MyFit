import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';
import { EMPTY_NUMBER } from '../_common/empty-number.js';

const required = () => m['validation.required']();

export const macroTrackingMetricsSchema = z.object({
	bodyweight: z
		.number({ error: required })
		.min(0, { error: () => m['validation.nonNegative']() })
		.default(EMPTY_NUMBER),
	bodyweightUnit: z.enum(['kg', 'lb']),
	height: z
		.number({ error: required })
		.min(0, { error: () => m['validation.nonNegative']() })
		.default(EMPTY_NUMBER),
	heightUnit: z.enum(['cm', 'in']),
	// Starts with neither chosen: superforms would pick the first, and a wrong one changes the BMR
	// without anyone noticing. As with `EMPTY_NUMBER`, the schema rejects it on submit.
	gender: z.enum(['Male', 'Female'], { error: required }).default('' as unknown as 'Male'),
	age: z
		.number({ error: required })
		.min(0, { error: () => m['validation.nonNegative']() })
		.default(EMPTY_NUMBER),
	bodyFatPercentage: z
		.number({ error: required })
		.min(0, { error: () => m['validation.nonNegative']() })
		.max(100, { error: () => m['validation.percentMax']() })
		.default(EMPTY_NUMBER)
});

export type MacroTrackingMetricsSchema = z.infer<typeof macroTrackingMetricsSchema>;
