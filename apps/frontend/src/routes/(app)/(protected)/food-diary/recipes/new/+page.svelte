<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import SaveIcon from '@lucide/svelte/icons/save';
	import posthog from 'posthog-js';
	import { m } from '#lib/paraglide/messages.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { useSaveRecipe } from '#lib/features/food-diary/recipe/mutations/save.js';
	import type { RecipeFormSchema } from '#lib/features/food-diary/recipe/model/schema.js';
	import RecipeForm from '../components/recipe-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const saveRecipe = useSaveRecipe();

	async function handleSubmit(recipe: RecipeFormSchema) {
		await saveRecipe.mutateAsync({ recipe, userId: data.ownerId });
		posthog.capture('recipe_created', { food_count: recipe.ingredients.length });
		markRecentChange(recipe.id);
		await goto(resolve(`food-diary/recipes?${page.url.searchParams.toString()}`));
	}
</script>

<RecipeForm
	takenNames={data.takenNames}
	history={data.history}
	formId="create-recipe-form"
	onSubmit={handleSubmit}
>
	{#snippet submit()}
		<Button type="submit" class="mt-auto" form="create-recipe-form" disabled={saveRecipe.isPending}>
			{#if saveRecipe.isPending}
				<Spinner />
			{:else}
				{m['foodDiary.recipes.save']()}
				<SaveIcon />
			{/if}
		</Button>
	{/snippet}
</RecipeForm>
