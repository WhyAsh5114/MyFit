<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import CirclePlusIcon from '@lucide/svelte/icons/circle-plus';
	import SaladIcon from '@lucide/svelte/icons/salad';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { matchesHistorySearch } from '#lib/domain/food-history/rank.js';
	import RecipeRows from '#lib/components/food/recipe-rows.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let search = $state('');
	const typed = $derived(search.trim());
	const recipes = $derived(
		typed.length === 0
			? data.recipes
			: data.recipes.filter((recipe) => matchesHistorySearch({ productName: recipe.name }, typed))
	);
</script>

<div class="flex gap-2">
	<InputGroup.Root>
		<InputGroup.Input
			placeholder={m['foodDiary.recipes.searchPlaceholder']()}
			aria-label={m['foodDiary.recipes.search']()}
			bind:value={search}
		/>
		<InputGroup.Addon>
			<SearchIcon />
		</InputGroup.Addon>
	</InputGroup.Root>
	<Button class="h-11" href={resolve(`food-diary/recipes/new?${page.url.searchParams.toString()}`)}>
		{m['foodDiary.recipes.create']()}
		<CirclePlusIcon />
	</Button>
</div>

{#if data.recipes.length === 0}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SaladIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.recipes.emptyTitle']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.recipes.emptyDescription']()}</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else if recipes.length === 0}
	<p class="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
		<SearchIcon class="size-4 shrink-0" />
		{m['foodDiary.recipes.noMatches']()}
	</p>
{:else}
	<RecipeRows
		{recipes}
		mealTimes={data.history.mealTimes}
		meals={data.meals}
		mealFilterId={
			data.meals.find((meal) => meal.id === page.url.searchParams.get('meal-id'))?.id ?? null
		}
		date={data.date}
		ownerId={data.ownerId}
	/>
{/if}
