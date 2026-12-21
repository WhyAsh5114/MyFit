<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { ChevronRightIcon, CirclePlusIcon, SaladIcon, SearchIcon } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import { matchesHistorySearch } from '#lib/domain/food-history/rank.js';
	import { recipeDetail } from '#lib/features/food-diary/recipe/recipe-detail.js';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';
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
	<Button class="h-11" href={resolve('food-diary/goals/recipes/new')}>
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
	<div class="flex flex-col rounded-lg border shadow-sm">
		{#each recipes as recipe (recipe.id)}
			<Item.Root
				class={cn(
					'rounded-none border-0 bg-card py-3 not-last:border-b first:rounded-t-lg last:rounded-b-lg',
					{
						'animate-highlight': isRecentChange(recipe.id)
					}
				)}
			>
				{#snippet child({ props })}
					<a
						href={resolve(`food-diary/goals/recipes/${recipe.id}`)}
						{...props}
						{@attach revealIfRecent(recipe.id)}
					>
						<Item.Content class="min-w-0">
							<Item.Title class="block! w-full! min-w-0 truncate">{recipe.name}</Item.Title>
							<Item.Description class="truncate tabular-nums">
								{recipeDetail(recipe.ingredients)}
							</Item.Description>
						</Item.Content>
						<ChevronRightIcon class="size-4 shrink-0 text-muted-foreground" />
					</a>
				{/snippet}
			</Item.Root>
		{/each}
	</div>
{/if}
