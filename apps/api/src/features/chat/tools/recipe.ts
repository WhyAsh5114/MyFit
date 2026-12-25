import z from 'zod';
import {
	coercedOptionalNutrientsShape,
	coercedRequiredNutrientsShape,
	eatenNutrients,
	extraNutrients,
	localDateTime
} from './_common.js';

/** One ingredient to create or add to a recipe, with nutrient values per 100 g. */
const recipeIngredientInput = z.object({
	name: z.string().min(1).describe('The name of the food.'),
	brands: z
		.string()
		.optional()
		.nullable()
		.describe('The brand, when the food is a branded product (for example from searchFoods).'),
	quantityG: z.coerce
		.number()
		.positive()
		.describe('Amount in grams for one portion of the recipe.'),
	...coercedRequiredNutrientsShape,
	...coercedOptionalNutrientsShape
});

export const recipeTools = {
	readRecipes: {
		description:
			"Read the user's saved recipes from their device, with each recipe's id, name, ingredients (with ids and scaled nutrients), and totals per portion. Call it before logging, editing, or deleting a recipe, or when the user asks about their recipes. Never guess a recipe or ingredient id.",
		inputSchema: z.object({
			query: z
				.string()
				.optional()
				.describe(
					'Optional search text to filter recipes by name or ingredient name. Leave out to list all recipes.'
				),
			detail: z
				.enum(['macros', 'full'])
				.optional()
				.describe(
					'"macros" (default) gives calories and macros. "full" also gives every other nutrient each ingredient has.'
				)
		}),
		outputSchema: z.object({
			recipes: z.array(
				z.object({
					id: z.string(),
					name: z.string(),
					totals: z.object({ ...eatenNutrients, nutrients: extraNutrients.optional() }),
					ingredients: z.array(
						z.object({
							id: z.string(),
							name: z.string(),
							brands: z.string().nullable(),
							quantityG: z.number(),
							...eatenNutrients,
							nutrients: extraNutrients.optional()
						})
					)
				})
			)
		})
	},
	logRecipe: {
		description:
			'Propose logging a saved recipe by the id readRecipes gives. The user sees a card with the scaled calories, macros, and foods, can adjust portions or the meal, and confirms with one tap. Logging adds each food as its own diary entry.',
		inputSchema: z.object({
			recipeId: z.string().describe('The id of the recipe to log, from readRecipes.'),
			portions: z.coerce
				.number()
				.positive()
				.optional()
				.describe('Number of portions eaten (defaults to 1).'),
			meal: z
				.string()
				.optional()
				.nullable()
				.describe(
					"One of the user's meal names, exactly as listed. Use the meal the user named, otherwise the one that fits their local time. Leave it out when they have no meals."
				),
			eatenAt: localDateTime
				.optional()
				.nullable()
				.describe(
					'When it was eaten, as the user\'s local date and time (YYYY-MM-DDTHH:mm). Leave it out for "now"; set it only when the user says when.'
				)
		}),
		outputSchema: z.object({
			logged: z.boolean(),
			cancelled: z.boolean(),
			notFound: z.boolean(),
			recipeName: z.string().nullable(),
			/** The portions the user logged, which can differ from the proposed amount. */
			portions: z.number().nullable(),
			/** The meal the user logged it under, which can differ from the proposed one. */
			meal: z.string().nullable(),
			totals: z.object(eatenNutrients).nullable(),
			foods: z.array(z.object({ name: z.string(), quantityG: z.number(), kcal: z.number() }))
		})
	},
	createRecipe: {
		description:
			"Propose creating a new saved recipe. The user sees a card with the recipe's total calories, macros, and ingredients, and confirms with one tap. Nutrient values on each ingredient are per 100 g. Recipe names are unique per user, so call readRecipes first if a name might already exist.",
		inputSchema: z.object({
			name: z.string().trim().min(1).describe('The name of the recipe.'),
			ingredients: z
				.array(recipeIngredientInput)
				.min(1)
				.max(50)
				.describe('The foods in one portion of the recipe, with per-100 g nutrition.')
		}),
		outputSchema: z.object({
			saved: z.boolean(),
			id: z.string().nullable(),
			name: z.string(),
			duplicateName: z.boolean().optional()
		})
	},
	updateRecipe: {
		description:
			'Propose changes to an existing saved recipe, by the id readRecipes gives. The user sees the calorie and macro delta and only what changes (rename, added, changed, or removed ingredients) on one card and confirms with one tap. Set only what changes. Nutrient values are per 100 g, not scaled. A recipe must keep at least one ingredient. Never edit without reading recipes first, and never guess an id.',
		inputSchema: z.object({
			id: z.string().describe('The id of the recipe to change, from readRecipes.'),
			name: z.string().trim().min(1).optional().describe('A new name for the recipe.'),
			add: z
				.array(recipeIngredientInput)
				.max(50)
				.optional()
				.describe('Foods to add to the recipe. Nutrient values are per 100 g.'),
			update: z
				.array(
					z.object({
						id: z.string().describe('The id of the ingredient to change, from readRecipes.'),
						name: z.string().min(1).optional().describe('A new food name.'),
						brands: z.string().nullable().optional().describe('A new brand, or null to clear.'),
						quantityG: z.coerce.number().positive().optional().describe('A new amount in grams.'),
						energyKcal_100g: z.coerce.number().nonnegative().optional(),
						carbohydratesG_100g: z.coerce.number().nonnegative().optional(),
						fatG_100g: z.coerce.number().nonnegative().optional(),
						proteinsG_100g: z.coerce.number().nonnegative().optional(),
						...coercedOptionalNutrientsShape
					})
				)
				.max(50)
				.optional()
				.describe('Existing ingredients to change, by id. Set only the fields that change.'),
			remove: z
				.array(z.string())
				.max(50)
				.optional()
				.describe('Ids of ingredients to remove, from readRecipes.')
		}),
		outputSchema: z.object({
			updated: z.boolean(),
			cancelled: z.boolean(),
			notFound: z.boolean(),
			/** Ingredient ids the recipe doesn't have. Chats saved before this field lack it. */
			notFoundIngredients: z.array(z.string()).optional(),
			duplicateName: z.boolean().optional(),
			recipe: z
				.object({
					id: z.string(),
					name: z.string(),
					kcal: z.number(),
					carbsG: z.number(),
					fatG: z.number(),
					proteinG: z.number(),
					foods: z.array(z.string())
				})
				.nullable()
		})
	},
	deleteRecipes: {
		description:
			'Propose deleting saved recipes, by the ids readRecipes gives. The user sees every recipe on one card and confirms them all with one tap, or cancels. Put every recipe to delete in one call. Deleting a recipe keeps entries already logged from it in the diary. Never delete without reading recipes first, and never guess an id.',
		inputSchema: z.object({
			ids: z.array(z.string()).min(1).max(50).describe('The ids of the recipes to delete.')
		}),
		outputSchema: z.object({
			deleted: z.array(z.object({ name: z.string(), kcal: z.number() })),
			cancelled: z.boolean(),
			notFound: z.array(z.string())
		})
	}
};
