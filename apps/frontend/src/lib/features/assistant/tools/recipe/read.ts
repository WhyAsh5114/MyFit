import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import { foldText } from '#lib/domain/food-history/rank.js';
import { macrosFor } from '#lib/domain/nutrition/portion.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import { extraNutrients, round, sumNutrients } from '../_common/nutrients.js';

type Input = MyUITools['readRecipes']['input'];
type Output = MyUITools['readRecipes']['output'];

/**
 * Answers the model's `readRecipes` call from the recipes saved on this device, with each
 * ingredient's scaled nutrients and a total per portion. Optional `query` filters by recipe name
 * or ingredient name.
 */
export async function readRecipes(userId: string, { query, detail }: Input = {}): Promise<Output> {
	const all = await getRecipes(noDepends, userId);
	const needle = query ? foldText(query.trim()) : '';
	const matched = needle
		? all.filter(
				(recipe) =>
					foldText(recipe.name).includes(needle) ||
					recipe.ingredients.some((ingredient) => foldText(ingredient.productName).includes(needle))
			)
		: all;

	return {
		recipes: matched.map((recipe) => {
			const ingredients = recipe.ingredients.map((ingredient) => {
				const macros = macrosFor(ingredient, ingredient.quantityG);
				return {
					id: ingredient.id,
					name: ingredient.productName,
					brands: ingredient.brands ?? null,
					quantityG: round(ingredient.quantityG),
					kcal: round(macros.kcal),
					carbsG: round(macros.carbsG),
					fatG: round(macros.fatG),
					proteinG: round(macros.proteinG),
					...(detail === 'full' && {
						nutrients: extraNutrients(ingredient, ingredient.quantityG)
					})
				};
			});
			return {
				id: recipe.id,
				name: recipe.name,
				totals: {
					kcal: round(ingredients.reduce((sum, item) => sum + item.kcal, 0)),
					carbsG: round(ingredients.reduce((sum, item) => sum + item.carbsG, 0)),
					fatG: round(ingredients.reduce((sum, item) => sum + item.fatG, 0)),
					proteinG: round(ingredients.reduce((sum, item) => sum + item.proteinG, 0)),
					...(detail === 'full' && {
						nutrients: sumNutrients(ingredients.map((item) => item.nutrients ?? {}))
					})
				},
				ingredients
			};
		})
	};
}
