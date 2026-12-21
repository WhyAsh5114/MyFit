import z from 'zod';
import { m } from '#lib/paraglide/messages.js';
import { foodEntryFormSchema } from '../../food-entry/model/schema.js';

/** One food in a recipe: a food entry's food and amount, without a time or a meal. */
export const recipeIngredientSchema = foodEntryFormSchema
	.omit({ eatenAt: true, mealId: true })
	.extend({ id: z.string() });

/**
 * A recipe's name and foods. Names are unique per user, so `takenNames` are the names of the
 * user's other recipes.
 */
export const recipeFormSchema = (takenNames: readonly string[] = []) =>
	z.object({
		id: z.string(),
		name: z
			.string()
			.trim()
			.min(1, { error: () => m['validation.required']() })
			.refine((name) => !takenNames.includes(name), {
				error: () => m['foodDiary.recipes.nameTaken']()
			}),
		ingredients: z
			.array(recipeIngredientSchema)
			.min(1, { error: () => m['foodDiary.recipes.noFoodsError']() })
	});

export type RecipeIngredientSchema = z.infer<typeof recipeIngredientSchema>;
export type RecipeFormSchema = z.infer<ReturnType<typeof recipeFormSchema>>;

/** How a recipe is logged: how many portions, when and in which meal. */
export const logRecipeFormSchema = z.object({
	portions: z
		.number()
		.positive({ error: () => m['validation.positive']() })
		.default(1),
	eatenAt: z.date(),
	mealId: z
		.string()
		.transform((val) => (val === '' ? null : val))
		.optional()
		.nullable()
});

export type LogRecipeFormSchema = z.infer<typeof logRecipeFormSchema>;
