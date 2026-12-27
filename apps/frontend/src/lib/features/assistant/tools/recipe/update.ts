import type { MyUITools } from '@myfit/api';
import { OPTIONAL_NUTRIENT_FIELDS } from '@myfit/shared/nutrition';
import { noDepends } from '#lib/data/dependencies.js';
import { forQuantity, totalMacros, type Macros } from '#lib/domain/nutrition/portion.js';
import { getRecipeById } from '#lib/features/food-diary/recipe/queries/get-by-id.js';
import { getRecipes } from '#lib/features/food-diary/recipe/queries/get.js';
import {
	recipeIngredientSchema,
	type RecipeFormSchema,
	type RecipeIngredientSchema
} from '#lib/features/food-diary/recipe/model/schema.js';
import { heaviestFirst } from '#lib/features/food-diary/_common/food-order.js';
import type { AnswerTool } from '../_common/answer-tool.js';
import { round } from '../_common/nutrients.js';
import { ingredientInputToSchema } from './create.js';

type UpdateInput = MyUITools['updateRecipe']['input'];
type Output = MyUITools['updateRecipe']['output'];
type ExtraKey = (typeof OPTIONAL_NUTRIENT_FIELDS)[number]['key'];

const kcalOf = (per100g: number, quantityG: number) => Math.round(forQuantity(per100g, quantityG));

export type AddedIngredient = {
	id: string;
	name: string;
	quantityG: number;
	kcal: number;
};

export type RemovedIngredient = {
	id: string;
	name: string;
	quantityG: number;
	kcal: number;
};

export type ChangedIngredient = {
	id: string;
	beforeName: string;
	afterName: string;
	beforeQuantityG: number;
	afterQuantityG: number;
	beforeKcal: number;
	afterKcal: number;
	nutritionChanged: boolean;
};

export type PlannedRecipeUpdate = {
	notFound: boolean;
	/** Ids the edit changes or removes that the recipe doesn't have. */
	notFoundIngredients: string[];
	duplicateName: boolean;
	emptyIngredients: boolean;
	beforeName: string;
	afterName: string;
	nameChanged: boolean;
	beforeTotals: Macros;
	afterTotals: Macros;
	added: AddedIngredient[];
	changed: ChangedIngredient[];
	removed: RemovedIngredient[];
	unchanged: string[];
	hasChanges: boolean;
	nextRecipe: RecipeFormSchema | null;
};

/**
 * Plans an `updateRecipe` proposal against the recipe on this device, computing the before/after
 * totals, the exact added/changed/removed ingredient diff, and the `RecipeFormSchema` to write on
 * confirm. Missing recipes and ingredients, name collisions, and edits that would leave zero foods
 * are flagged.
 */
export async function planRecipeUpdate(
	userId: string,
	input: UpdateInput
): Promise<PlannedRecipeUpdate> {
	const recipe = await getRecipeById(noDepends, { userId, id: input.id });
	if (!recipe) {
		const empty: Macros = { kcal: 0, carbsG: 0, fatG: 0, proteinG: 0 };
		return {
			notFound: true,
			notFoundIngredients: [],
			duplicateName: false,
			emptyIngredients: false,
			beforeName: '',
			afterName: '',
			nameChanged: false,
			beforeTotals: empty,
			afterTotals: empty,
			added: [],
			changed: [],
			removed: [],
			unchanged: [],
			hasChanges: false,
			nextRecipe: null
		};
	}

	const nextName = input.name?.trim() || recipe.name;
	const nameChanged = nextName !== recipe.name;
	let duplicateName = false;
	if (nameChanged) {
		const all = await getRecipes(noDepends, userId);
		duplicateName = all.some((other) => other.id !== recipe.id && other.name.trim() === nextName);
	}

	const removeIds = new Set(input.remove ?? []);
	const editsById = new Map((input.update ?? []).map((edit) => [edit.id, edit]));

	const ingredientIds = new Set(recipe.ingredients.map(({ id }) => id));
	const notFoundIngredients = [...new Set([...editsById.keys(), ...removeIds])].filter(
		(id) => !ingredientIds.has(id)
	);

	const removed: RemovedIngredient[] = [];
	const changed: ChangedIngredient[] = [];
	const unchanged: string[] = [];
	const keptIngredients: RecipeIngredientSchema[] = [];

	for (const current of recipe.ingredients) {
		if (removeIds.has(current.id)) {
			removed.push({
				id: current.id,
				name: current.productName,
				quantityG: current.quantityG,
				kcal: kcalOf(current.energyKcal_100g, current.quantityG)
			});
			continue;
		}

		const edit = editsById.get(current.id);
		if (!edit) {
			unchanged.push(current.productName);
			keptIngredients.push(recipeIngredientSchema.parse(current));
			continue;
		}

		const merged: Record<string, unknown> = { ...current };
		let nutritionChanged = false;
		if (edit.name !== undefined && edit.name.trim() !== current.productName) {
			merged.productName = edit.name.trim();
		}
		if (edit.brands !== undefined && edit.brands !== current.brands) {
			merged.brands = edit.brands;
		}
		if (edit.quantityG !== undefined && edit.quantityG !== current.quantityG) {
			merged.quantityG = edit.quantityG;
		}
		for (const key of [
			'energyKcal_100g',
			'carbohydratesG_100g',
			'fatG_100g',
			'proteinsG_100g'
		] as const) {
			const val = edit[key];
			if (val !== undefined && val !== current[key]) {
				merged[key] = val;
				nutritionChanged = true;
			}
		}
		for (const { key } of OPTIONAL_NUTRIENT_FIELDS) {
			const val = edit[key as ExtraKey];
			const prev = current[key] ?? null;
			if (val !== undefined && val !== prev) {
				merged[key] = val;
				nutritionChanged = true;
			}
		}

		const next = recipeIngredientSchema.parse(merged);
		keptIngredients.push(next);

		const beforeKcal = kcalOf(current.energyKcal_100g, current.quantityG);
		const afterKcal = kcalOf(next.energyKcal_100g, next.quantityG);
		const didChange =
			next.productName !== current.productName ||
			next.brands !== current.brands ||
			next.quantityG !== current.quantityG ||
			nutritionChanged;

		if (didChange) {
			changed.push({
				id: current.id,
				beforeName: current.productName,
				afterName: next.productName,
				beforeQuantityG: current.quantityG,
				afterQuantityG: next.quantityG,
				beforeKcal,
				afterKcal,
				nutritionChanged
			});
		} else {
			unchanged.push(current.productName);
		}
	}

	const addedSchemas = (input.add ?? []).map(ingredientInputToSchema);
	const added: AddedIngredient[] = addedSchemas.map((ing) => ({
		id: ing.id,
		name: ing.productName,
		quantityG: ing.quantityG,
		kcal: kcalOf(ing.energyKcal_100g, ing.quantityG)
	}));

	const nextIngredients = [...keptIngredients, ...addedSchemas].toSorted(heaviestFirst);
	const emptyIngredients = nextIngredients.length === 0;
	const beforeTotals = totalMacros(recipe.ingredients);
	const afterTotals = totalMacros(nextIngredients);
	const hasChanges = nameChanged || added.length > 0 || changed.length > 0 || removed.length > 0;

	return {
		notFound: false,
		notFoundIngredients,
		duplicateName,
		emptyIngredients,
		beforeName: recipe.name,
		afterName: nextName,
		nameChanged,
		beforeTotals,
		afterTotals,
		added,
		changed,
		removed,
		unchanged,
		hasChanges,
		nextRecipe: emptyIngredients
			? null
			: {
					id: recipe.id,
					name: nextName,
					ingredients: nextIngredients
				}
	};
}

/** What the model is told a recipe is, once it is updated. */
export const summarizeRecipeUpdate = (planned: PlannedRecipeUpdate) =>
	({
		id: planned.nextRecipe?.id ?? '',
		name: planned.afterName,
		kcal: round(planned.afterTotals.kcal),
		carbsG: round(planned.afterTotals.carbsG),
		fatG: round(planned.afterTotals.fatG),
		proteinG: round(planned.afterTotals.proteinG),
		foods: (planned.nextRecipe?.ingredients ?? []).map((ingredient) => ingredient.productName)
	}) satisfies NonNullable<Output['recipe']>;

/** Whether the edit names only a recipe or ingredients that are gone, so there is nothing to confirm. */
export const isNothingFound = ({
	notFound,
	notFoundIngredients,
	hasChanges
}: PlannedRecipeUpdate) => notFound || (notFoundIngredients.length > 0 && !hasChanges);

/** Answers at once when nothing the edit names was found. */
export const answerUpdateRecipe: AnswerTool<'updateRecipe'> = async (userId, input) => {
	const planned = await planRecipeUpdate(userId, input);
	if (!isNothingFound(planned)) return null;
	const { notFound, notFoundIngredients } = planned;
	return { updated: false, cancelled: false, notFound, notFoundIngredients, recipe: null };
};
