import type { InferUITools } from 'ai';
import z from 'zod';
import { activityEntryTools } from './activity-entry.js';
import { foodEntryTools } from './food-entry.js';
import { recipeTools } from './recipe.js';
import { searchTools } from './search.js';

/** Tools over the user's data, which is on their device: the app answers them. */
const appTools = {
	requireClarification: {
		description: 'Ask the user a clarifying question with multiple choice answers.',
		inputSchema: z.object({
			message: z.string().describe('The clarifying question to ask the user.'),
			choices: z
				.array(z.string())
				.describe('The multiple choice options for the user to pick from.')
		}),
		outputSchema: z.string()
	},
	...foodEntryTools,
	...activityEntryTools,
	...recipeTools
};

export const tools = { ...appTools, ...searchTools };

export type AppTool = keyof typeof appTools;

export type MyUITools = InferUITools<typeof tools>;
