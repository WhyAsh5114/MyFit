import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import { forQuantity, totalMacros } from '#lib/domain/nutrition/portion.js';
import type { FoodEntryFormSchema } from '#lib/features/food-diary/food-entry/model/schema.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import type { AnswerTool } from '../_common/answer-tool.js';

type Output = MyUITools['logRecipe']['output'];

const NOTHING_LOGGED: Output = {
	logged: false,
	cancelled: false,
	notFound: false,
	recipeName: null,
	portions: null,
	meal: null,
	totals: null,
	foods: []
};

/** Reads the recipe a `logRecipe` call names from this device, or `null` when it no longer exists. */
export const findRecipeToLog = (userId: string, recipeId: string) =>
	getRecipeById(noDepends, { userId, id: recipeId });

/** Answers at once when the recipe is gone, as there is nothing to confirm. */
export const answerLogRecipe: AnswerTool<'logRecipe'> = async (userId, { recipeId }) =>
	(await findRecipeToLog(userId, recipeId)) ? null : { ...NOTHING_LOGGED, notFound: true };

/** What the model is told when the user cancels. */
export const cancelledRecipeLog = (recipeName: string): Output => ({
	...NOTHING_LOGGED,
	cancelled: true,
	recipeName
});

/** What the model is told once `entries` are in the diary. */
export function summarizeRecipeLog(
	entries: FoodEntryFormSchema[],
	logged: { recipeName: string; portions: number; meal: string | null }
): Output {
	const round = (value: number) => Math.round(value * 10) / 10;
	const totals = totalMacros(entries);
	return {
		...NOTHING_LOGGED,
		...logged,
		logged: true,
		totals: {
			kcal: round(totals.kcal),
			carbsG: round(totals.carbsG),
			fatG: round(totals.fatG),
			proteinG: round(totals.proteinG)
		},
		foods: entries.map((entry) => ({
			name: entry.productName,
			quantityG: round(entry.quantityG),
			kcal: Math.round(forQuantity(entry.energyKcal_100g, entry.quantityG))
		}))
	};
}
