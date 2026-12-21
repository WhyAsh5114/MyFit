<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import posthog from 'posthog-js';
	import { m } from '#lib/paraglide/messages.js';
	import FoodRow from '#lib/components/food/food-row.svelte';
	import { usualMealAt } from '#lib/domain/food-history/rank.js';
	import { momentOnDay } from '#lib/features/food-diary/_common/day-bounds.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { useCreateFoodEntries } from '#lib/features/food-diary/food-entry/mutations/create-many.js';
	import { recipeToFoodEntries } from '#lib/features/food-diary/recipe/model/mapper.js';
	import { recipeDetail } from '#lib/features/food-diary/recipe/recipe-detail.js';
	import type { PageData } from '../$types';

	type Recipe = PageData['recipes'][number];

	type Props = {
		recipes: Recipe[];
		mealTimes: PageData['history']['mealTimes'];
		meals: PageData['meals'];
		/** The meal filter's meal, which wins over the time of day. */
		mealFilterId: string | null;
		/** The page's search params, carried to the recipe's page. */
		params: SvelteURLSearchParams;
		date: string | undefined;
		ownerId: string;
	};
	let { recipes, mealTimes, meals, mealFilterId, params, date, ownerId }: Props = $props();

	const activeMealIds = $derived(new Set(meals.map((meal) => meal.id)));

	/** The meal filter's meal, else the meal the user usually logs at this time of day. */
	const mealId = $derived(mealFilterId ?? usualMealAt(mealTimes, activeMealIds, momentOnDay(date)));

	const recipeHref = (recipe: Recipe) => {
		const query = new SvelteURLSearchParams(params);
		if (mealId) query.set('meal-id', mealId);
		return resolve(`food-diary/${date}/add-food/recipes/${recipe.id}?${query.toString()}`);
	};

	const createFoodEntries = useCreateFoodEntries();
	let loggingId = $state<string | null>(null);

	/** Log every food of a recipe at its saved amount, and show them on the diary. */
	async function logRecipe(recipe: Recipe) {
		loggingId = recipe.id;
		try {
			const entries = recipeToFoodEntries(recipe.ingredients, {
				eatenAt: momentOnDay(date),
				mealId,
				portions: 1
			});
			const created = await createFoodEntries.mutateAsync({
				entries,
				userId: ownerId,
				recipeId: recipe.id
			});
			posthog.capture('recipe_logged', {
				source: 'quick',
				food_count: entries.length,
				portions: 1
			});
			markRecentChange(...created.map((entry) => entry.id));
			await goto(resolve(`food-diary/${date}`));
		} catch {
			// The mutation's onError has already told the user.
		} finally {
			loggingId = null;
		}
	}
</script>

<h2 class="text-sm font-medium text-muted-foreground">{m['foodDiary.recipesTitle']()}</h2>
{#each recipes as recipe (recipe.id)}
	<FoodRow
		name={recipe.name}
		detail={recipeDetail(recipe.ingredients)}
		href={recipeHref(recipe)}
		action={{
			label: m['foodDiary.recipes.logRecipe']({ name: recipe.name }),
			onclick: () => void logRecipe(recipe)
		}}
		pending={loggingId === recipe.id}
		disabled={createFoodEntries.isPending}
	/>
{/each}
