<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import CircleCheckBigIcon from '@lucide/svelte/icons/circle-check-big';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import posthog from 'posthog-js';
	import { m } from '#lib/paraglide/messages.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { useCreateFoodEntries } from '#lib/features/food-diary/food-entry/mutations/create-many.js';
	import { recipeToFoodEntries } from '#lib/features/food-diary/recipe/model/mapper.js';
	import type { LogRecipeFormSchema } from '#lib/features/food-diary/recipe/model/schema.js';
	import LogRecipeForm from './components/log-recipe-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const createFoodEntries = useCreateFoodEntries();

	async function handleSubmit(form: LogRecipeFormSchema) {
		if (!data.recipe) return;
		const entries = recipeToFoodEntries(data.recipe.ingredients, {
			eatenAt: form.eatenAt,
			mealId: form.mealId ?? null,
			portions: form.portions
		});
		const created = await createFoodEntries.mutateAsync({
			entries,
			userId: data.ownerId,
			recipeId: data.recipe.id
		});
		posthog.capture('recipe_logged', {
			source: 'detail',
			food_count: entries.length,
			portions: form.portions
		});
		markRecentChange(...created.map((entry) => entry.id));
		await goto(resolve(`food-diary/${data.date}`));
	}
</script>

{#if !data.recipe}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SearchXIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.recipes.notFound']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.recipes.notFoundDescription']()}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="secondary" href={resolve(`food-diary/${data.date}/add-food`)}>
				<SearchIcon />{m['foodDiary.searchForFoods']()}
			</Button>
		</Empty.Content>
	</Empty.Root>
{:else}
	<LogRecipeForm
		recipe={data.recipe}
		meals={data.meals}
		initialData={{ portions: 1, eatenAt: data.eatenAt, mealId: data.mealId }}
		formId="log-recipe-form"
		onSubmit={handleSubmit}
	>
		{#snippet submit()}
			<Button
				type="submit"
				class="mt-auto"
				form="log-recipe-form"
				disabled={createFoodEntries.isPending}
			>
				{#if createFoodEntries.isPending}
					<Spinner />
				{:else}
					{m['foodDiary.recipes.logFoods']()}
					<CircleCheckBigIcon />
				{/if}
			</Button>
		{/snippet}
	</LogRecipeForm>
{/if}
