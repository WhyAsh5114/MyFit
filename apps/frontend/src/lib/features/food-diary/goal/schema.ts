import { z } from 'zod';
import { round } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';
import { EMPTY_NUMBER } from '../_common/empty-number.js';

const required = () => m['validation.required']();

// One schema for each part of the goal, because each is set on its own page.

export const bodySchema = z.object({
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
	/** Optional: no calculation uses it. */
	bodyFatPercentage: z
		.number()
		.min(0, { error: () => m['validation.nonNegative']() })
		.max(100, { error: () => m['validation.percentMax']() })
		.nullable()
		.default(null)
});

export const activitySchema = z
	.object({
		adjustmentType: z.enum(['Manual', 'Static', 'Dynamic']).default('Manual'),
		/** The fixed amount. Kept while another option is chosen, and saved only with `Static`. */
		staticCalories: z.number().nullable().default(null)
	})
	.refine((data) => data.adjustmentType !== 'Static' || (data.staticCalories ?? 0) > 0, {
		path: ['staticCalories'],
		error: required
	});

export const weightChangeSchema = z.object({
	weeklyCaloricChange: z.number().default(0)
});

export const macrosSchema = z
	.object({
		quantifier: z.enum(['Percentage', 'Absolute']).default('Percentage'),
		carbsG: z.number().nullable().default(30),
		fatG: z.number().nullable().default(30),
		proteinG: z.number().nullable().default(40)
	})
	.refine(
		(data) => {
			if (data.quantifier !== 'Percentage') return true;
			// Rounded, because 33.4 + 33.3 + 33.3 is 99.99999999999999.
			const total = round((data.carbsG ?? 0) + (data.fatG ?? 0) + (data.proteinG ?? 0));

			if (data.carbsG !== null && data.fatG !== null && data.proteinG !== null) {
				return total === 100;
			}
			return total <= 100;
		},
		{ error: () => m['validation.macroPercentTotal']() }
	);

type Body = z.infer<typeof bodySchema>;

/** The whole goal. Every part but the body has a default. */
export type Goal = {
	/** Null until it is filled in, because there is no calorie goal without it. */
	body: Body | null;
	activity: z.infer<typeof activitySchema>;
	weightChange: z.infer<typeof weightChangeSchema>;
	macros: z.infer<typeof macrosSchema>;
};

/** The parts of the goal being saved. */
export type GoalChanges = Partial<Goal & { body: Body }>;
