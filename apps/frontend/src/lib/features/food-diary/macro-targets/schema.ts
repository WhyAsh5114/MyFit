import { z } from 'zod';
import { round } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';

export const macroTargetsSchema = z
	.object({
		proteinG: z.number().nullable().default(40),
		carbsG: z.number().nullable().default(30),
		fatG: z.number().nullable().default(30),
		weeklyCaloricChange: z.number().default(0),
		quantifier: z.enum(['Percentage', 'Absolute']).default('Percentage')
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

export type MacroTargetsSchema = z.infer<typeof macroTargetsSchema>;
