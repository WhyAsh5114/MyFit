import type { AppTool, MyUITools } from '@myfit/api';
import type { AnswerTool } from './_common/answer-tool.js';
import { answerDeleteActivityEntries } from './activity-entry/delete.js';
import { readActivityEntries } from './activity-entry/read.js';
import { answerUpdateActivityEntries } from './activity-entry/update.js';
import { answerDeleteFoodEntries } from './food-entry/delete.js';
import { readFoodEntries } from './food-entry/read.js';
import { answerUpdateFoodEntries } from './food-entry/update.js';
import { answerDeleteRecipes } from './recipe/delete.js';
import { answerLogRecipe } from './recipe/log.js';
import { readRecipes } from './recipe/read.js';
import { answerUpdateRecipe } from './recipe/update.js';

const waitForUser = async () => null;

/**
 * Every tool the app answers, and how. A read is answered at once. A change to saved data is
 * answered at once only when the device has none of it, since the card would be empty. Anything
 * else waits for the user.
 */
const appTools: { [K in AppTool]: AnswerTool<K> } = {
	requireClarification: waitForUser,

	readFoodEntries,
	createFoodEntry: waitForUser,
	updateFoodEntries: answerUpdateFoodEntries,
	deleteFoodEntries: answerDeleteFoodEntries,

	readActivityEntries,
	createActivityEntry: waitForUser,
	updateActivityEntries: answerUpdateActivityEntries,
	deleteActivityEntries: answerDeleteActivityEntries,

	readRecipes,
	logRecipe: answerLogRecipe,
	createRecipe: waitForUser,
	updateRecipe: answerUpdateRecipe,
	deleteRecipes: answerDeleteRecipes
};

/** Whether the app answers this call. The server answers the others. */
export const isAppToolCall = <T extends { toolName: string }>(
	call: T
): call is Extract<T, { toolName: AppTool }> => call.toolName in appTools;

/** The app's own answer to a tool call, or `null` when it is the user's to give. */
export const answerToolCall = <K extends AppTool>(
	userId: string,
	tool: K,
	input: MyUITools[K]['input']
) => appTools[tool](userId, input);
