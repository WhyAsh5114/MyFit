import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import { totalMacros } from '#lib/domain/nutrition/portion.js';
import { getRecipesByIds } from '#lib/features/food-diary/recipe/queries/get-by-ids.js';
import type { AnswerTool } from '../_common/answer-tool.js';

type Output = MyUITools['deleteRecipes']['output'];

/** A recipe the model asked to delete, as the card shows it. */
export type RecipeToDelete = {
	id: string;
	name: string;
	foods: string[];
	kcal: number;
};

/**
 * The recipes a `deleteRecipes` call names, read from this device rather than taken from the
 * model, so the card shows what will really be deleted. Ids with no recipe are listed apart.
 */
export async function findRecipesToDelete(userId: string, ids: string[]) {
	const recipes = await getRecipesByIds(noDepends, { userId, ids });
	const found = new Set(recipes.map((recipe) => recipe.id));
	return {
		recipes: recipes.map((recipe): RecipeToDelete => ({
			id: recipe.id,
			name: recipe.name,
			foods: recipe.ingredients.map((ingredient) => ingredient.productName),
			kcal: Math.round(totalMacros(recipe.ingredients).kcal)
		})),
		notFound: [...new Set(ids)].filter((id) => !found.has(id))
	};
}

/** What the model is told a recipe was, once it is deleted. */
export const summarizeDeletedRecipe = (recipe: Pick<RecipeToDelete, 'name' | 'kcal'>) =>
	({
		name: recipe.name,
		kcal: recipe.kcal
	}) satisfies Output['deleted'][number];

/** Answers at once when none of the ids match, as there is nothing to confirm. */
export const answerDeleteRecipes: AnswerTool<'deleteRecipes'> = async (userId, { ids }) => {
	const { recipes, notFound } = await findRecipesToDelete(userId, ids);
	return recipes.length > 0 ? null : { deleted: [], cancelled: false, notFound };
};
