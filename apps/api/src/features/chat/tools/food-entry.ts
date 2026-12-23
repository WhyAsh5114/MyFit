import z from 'zod';
import {
	coercedOptionalNutrientsShape,
	coercedRequiredNutrientsShape,
	eatenNutrients,
	extraNutrients,
	isoDate,
	localDateTime
} from './_common.js';

/** An entry as the user recognizes it, for the model's answer after a delete. */
const entrySummary = z.object({
	name: z.string(),
	quantityG: z.number(),
	date: isoDate,
	time: z.string()
});

export const foodEntryTools = {
	createFoodEntry: {
		description:
			'Propose a food entry. The user sees a card with the values and the meal, can change the meal, and confirms it. Nutrient values are per 100 g.',
		inputSchema: z.object({
			name: z.string().describe('The name of the food.'),
			brands: z
				.string()
				.optional()
				.nullable()
				.describe('The brand, when the food is a branded product (for example from searchFoods).'),
			meal: z
				.string()
				.optional()
				.nullable()
				.describe(
					"One of the user's meal names, exactly as listed. Use the meal the user named, otherwise the one that fits their local time. Leave it out when they have no meals."
				),
			quantityG: z.coerce.number().positive().describe('Amount eaten in grams.'),
			eatenAt: localDateTime
				.optional()
				.nullable()
				.describe(
					'When it was eaten, as the user\'s local date and time (YYYY-MM-DDTHH:mm). Leave it out for "now"; set it only when the user says when ("yesterday", "at 8 am", "last night").'
				),
			...coercedRequiredNutrientsShape,
			...coercedOptionalNutrientsShape
		}),
		outputSchema: z.object({
			logged: z.boolean(),
			/** The meal the user logged it under, which can differ from the proposed one. */
			meal: z.string().nullable()
		})
	},
	deleteFoodEntries: {
		description:
			'Propose deleting logged food entries, by the ids readFoodEntries gives. The user sees every entry on one card and confirms them all with one tap, or cancels. Put every entry to delete in one call. Never delete without reading the entries first, and never guess an id.',
		inputSchema: z.object({
			ids: z.array(z.string()).min(1).max(50).describe('The ids of the entries to delete.')
		}),
		outputSchema: z.object({
			/** What was deleted; empty when the user cancelled or none of the ids exist. */
			deleted: z.array(entrySummary),
			cancelled: z.boolean(),
			/** Ids that match no entry of the user's. */
			notFound: z.array(z.string())
		})
	},
	updateFoodEntries: {
		description:
			'Propose changes to logged food entries, by the ids readFoodEntries gives. The user sees each entry with its old and new values on one card and confirms them all with one tap, or cancels. Put every change in one call. Set only the fields that change. Nutrient values (including micronutrients like vitaminCMg_100g or ironMg_100g) are per 100 g, not for the amount eaten: readFoodEntries gives amounts for the quantity eaten, so divide by quantityG and multiply by 100. Never edit without reading the entries first, and never guess an id.',
		inputSchema: z.object({
			edits: z
				.array(
					z.object({
						id: z.string().describe('The id of the entry to change.'),
						name: z.string().min(1).optional().describe('A new name.'),
						quantityG: z.coerce.number().positive().optional().describe('A new amount in grams.'),
						meal: z
							.string()
							.nullable()
							.optional()
							.describe(
								"One of the user's meal names, exactly as listed, or null to take it out of its meal."
							),
						eatenAt: localDateTime.optional().describe('A new time it was eaten, in local time.'),
						energyKcal_100g: z.coerce.number().nonnegative().optional(),
						carbohydratesG_100g: z.coerce.number().nonnegative().optional(),
						fatG_100g: z.coerce.number().nonnegative().optional(),
						proteinsG_100g: z.coerce.number().nonnegative().optional(),
						// Per 100 g, like the four above; null clears a value. Fats, sugars, fiber, vitamins, minerals.
						...coercedOptionalNutrientsShape
					})
				)
				.min(1)
				.max(50)
		}),
		outputSchema: z.object({
			/** The entries as they are now; empty when the user cancelled or none of the ids exist. */
			updated: z.array(entrySummary.extend({ meal: z.string().nullable() })),
			cancelled: z.boolean(),
			/** Ids that match no entry of the user's. */
			notFound: z.array(z.string())
		})
	},
	readFoodEntries: {
		description:
			'Read the user\'s logged food entries, with the nutrients of each and the totals for each day. The app reads them on the user\'s device. Use it to answer questions about what they ate, their calories or macros, or how much is left, instead of guessing. By default it gives calories and macros only; set `detail` to "full" when the question is about micronutrients or other nutrients (vitamins, minerals, fiber, sugar, sodium, cholesterol, fat types, caffeine).',
		inputSchema: z.object({
			from: isoDate.describe("First day to read, as the user's local date."),
			to: isoDate
				.optional()
				.describe('Last day to read, inclusive. Defaults to `from`. At most 31 days after it.'),
			detail: z
				.enum(['macros', 'full'])
				.optional()
				.describe(
					'"macros" (default) gives calories, carbs, fat and protein. "full" also gives every other nutrient the entries have, per entry and per day.'
				)
		}),
		outputSchema: z.object({
			days: z.array(
				z.object({
					date: isoDate,
					entries: z.array(
						z.object({
							id: z.string(),
							/** The local time it was eaten, HH:mm. */
							time: z.string(),
							name: z.string(),
							quantityG: z.number(),
							meal: z.string().nullable(),
							...eatenNutrients,
							nutrients: extraNutrients.optional()
						})
					),
					totals: z.object({ ...eatenNutrients, nutrients: extraNutrients.optional() })
				})
			)
		})
	}
};
