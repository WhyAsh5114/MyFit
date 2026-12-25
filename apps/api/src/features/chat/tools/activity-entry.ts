import z from 'zod';
import { isoDate, localDateTime } from './_common.js';

const activityName = z.string().trim().min(1);
// The app's own form has the same limits: whole calories, and a cap that catches a typo.
const activityCalories = z.coerce.number().int().positive().max(100_000);

/** An activity as the user recognizes it, for the model's answer after a change. */
const activitySummary = z.object({
	name: z.string(),
	calories: z.number(),
	date: isoDate,
	time: z.string()
});

export const activityEntryTools = {
	createActivityEntry: {
		description:
			"Propose logging an activity, such as a run or a gym session, with the calories it burned. The user sees a card and confirms it. The calories are added to that day's calorie goal, on top of the daily activity from the user's Goals.",
		inputSchema: z.object({
			name: activityName.describe('A short name for the activity, such as "Evening run".'),
			calories: activityCalories.describe(
				'Calories burned, a whole number, as the user gave it. Never a number you made up.'
			),
			performedAt: localDateTime
				.optional()
				.nullable()
				.describe(
					'When it was done, as the user\'s local date and time (YYYY-MM-DDTHH:mm). Leave it out for "now"; set it only when the user says when ("yesterday", "at 7 am").'
				)
		}),
		outputSchema: z.object({ logged: z.boolean() })
	},
	deleteActivityEntries: {
		description:
			'Propose deleting logged activities, by the ids readActivityEntries gives. The user sees every activity on one card and confirms them all with one tap, or cancels. Put every activity to delete in one call. Never delete without reading the activities first, and never guess an id.',
		inputSchema: z.object({
			ids: z.array(z.string()).min(1).max(50).describe('The ids of the activities to delete.')
		}),
		outputSchema: z.object({
			/** What was deleted; empty when the user cancelled or none of the ids exist. */
			deleted: z.array(activitySummary),
			cancelled: z.boolean(),
			/** Ids that match no activity the user logged. */
			notFound: z.array(z.string())
		})
	},
	updateActivityEntries: {
		description:
			'Propose changes to logged activities, by the ids readActivityEntries gives. The user sees each activity with its old and new values on one card and confirms them all with one tap, or cancels. Put every change in one call. Set only the fields that change. Never edit without reading the activities first, and never guess an id.',
		inputSchema: z.object({
			edits: z
				.array(
					z.object({
						id: z.string().describe('The id of the activity to change.'),
						name: activityName.optional().describe('A new name.'),
						calories: activityCalories
							.optional()
							.describe('New calories burned, a whole number, as the user gave it.'),
						performedAt: localDateTime
							.optional()
							.describe('A new time it was done, in local time (YYYY-MM-DDTHH:mm).')
					})
				)
				.min(1)
				.max(50)
		}),
		outputSchema: z.object({
			/** The activities as they are now; empty when the user cancelled or none of the ids exist. */
			updated: z.array(activitySummary),
			cancelled: z.boolean(),
			/** Ids that match no activity the user logged. */
			notFound: z.array(z.string())
		})
	},
	readActivityEntries: {
		description:
			"Read the calories the user burned through activity on each day: the activities they logged, and the daily activity their Goals add (a fixed amount, or their steps). The app reads them on the user's device. Use it to answer questions about activity or calories burned instead of guessing.",
		inputSchema: z.object({
			from: isoDate.describe("First day to read, as the user's local date."),
			to: isoDate
				.optional()
				.describe('Last day to read, inclusive. Defaults to `from`. At most 31 days after it.')
		}),
		outputSchema: z.object({
			days: z.array(
				z.object({
					date: isoDate,
					/** The user's Goals count steps on this day, so walking and running are already in. */
					stepsCounted: z.boolean(),
					/** What Goals add for the day, or `null` for nothing. It has no id: it can't be changed. */
					daily: z.object({ calories: z.number(), steps: z.number().nullable() }).nullable(),
					/** The activities the user logged. */
					entries: z.array(
						z.object({
							id: z.string(),
							/** The local time it was done, HH:mm. */
							time: z.string(),
							name: z.string(),
							calories: z.number()
						})
					),
					/** `daily` and `entries` together. */
					totalCalories: z.number()
				})
			)
		})
	}
};
