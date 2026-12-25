import { noDepends } from '#lib/data/dependencies.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import type { AnswerTool } from '../_common/answer-tool.js';

/** Reads the recipe a `logRecipe` call names from this device, or `null` when it no longer exists. */
export const findRecipeToLog = (userId: string, recipeId: string) =>
	getRecipeById(noDepends, { userId, id: recipeId });

/** Answers at once when the recipe is gone, as there is nothing to confirm. */
export const answerLogRecipe: AnswerTool<'logRecipe'> = async (userId, { recipeId }) => {
	if (await findRecipeToLog(userId, recipeId)) return null;
	return {
		logged: false,
		cancelled: false,
		notFound: true,
		recipeName: null,
		portions: null,
		meal: null,
		totals: null,
		foods: []
	};
};
