import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import {
	recipeIngredientSchema,
	type RecipeFormSchema,
	type RecipeIngredientSchema
} from '#lib/features/food-diary/recipe/model/schema.js';
import { heaviestFirst } from '#lib/features/food-diary/_common/food-order.js';

type CreateInput = MyUITools['createRecipe']['input'];
type IngredientInput = CreateInput['ingredients'][number];

/** Turns an ingredient proposed by the model into a recipe ingredient with its own id. */
export function ingredientInputToSchema(input: IngredientInput): RecipeIngredientSchema {
	const { name, brands, ...rest } = input;
	return recipeIngredientSchema.parse({
		...rest,
		id: crypto.randomUUID(),
		productName: name.trim(),
		brands: brands ?? null,
		servingSize: null,
		servingQuantity: null,
		preferredUnit: 'g'
	});
}

/**
 * Turns a `createRecipe` proposal into the `RecipeFormSchema` to show and save (ingredients
 * heaviest first), and checks whether the user already has a recipe with that name.
 */
export async function prepareRecipeToCreate(userId: string, input: CreateInput) {
	const existing = await getRecipes(noDepends, userId);
	const name = input.name.trim();
	const duplicateName = existing.some((recipe) => recipe.name.trim() === name);
	const recipe: RecipeFormSchema = {
		id: crypto.randomUUID(),
		name,
		ingredients: input.ingredients.map(ingredientInputToSchema).toSorted(heaviestFirst)
	};
	return { recipe, duplicateName };
}
