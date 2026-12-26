<script lang="ts">
	import * as Empty from '#lib/components/ui/empty/index.js';
	import {
		useSearchNutritionData,
		type NutritionSearchResult
	} from '#lib/features/food-diary/nutrition-data/queries/search.js';
	import { InfiniteLoader, LoaderState } from 'svelte-infinite';
	import CloudOffIcon from '@lucide/svelte/icons/cloud-off';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { online } from 'svelte/reactivity/window';
	import { m } from '#lib/paraglide/messages.js';
	import type { Component, Snippet } from 'svelte';

	type Props = {
		/** The text to search the food database for. */
		search: string;
		/** Your foods matched above, so the database states stay small instead of filling the page. */
		compact: boolean;
		/** One result, drawn by the caller: Add food links it, the recipe picker adds it. */
		row: Snippet<[NutritionSearchResult]>;
	};
	let { search, compact, row }: Props = $props();

	const searchNutritionData = useSearchNutritionData(() => search);
	const loaderState = new LoaderState();

	const loadMore = async () => {
		await searchNutritionData.fetchNextPage();
	};

	// Sync query state to loaderState
	$effect(() => {
		if (searchNutritionData.isError) {
			loaderState.error();
		} else if (!searchNutritionData.hasNextPage) {
			loaderState.complete();
		} else {
			loaderState.loaded();
		}
	});
</script>

{#snippet empty(data: { title: string; description: string; icon: Component })}
	{#if compact}
		<p class="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
			<data.icon class="size-4 shrink-0" />
			{data.description}
		</p>
	{:else}
		<Empty.Root class="h-full">
			<Empty.Header>
				<Empty.Media variant="icon">
					<data.icon />
				</Empty.Media>
				<Empty.Title>{data.title}</Empty.Title>
				<Empty.Description>{data.description}</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/if}
{/snippet}

{#if !online.current}
	{@render empty({
		title: m['foodDiary.searchFoodsOffline'](),
		description: m['foodDiary.searchFoodsOfflineDescription'](),
		icon: CloudOffIcon
	})}
{:else if searchNutritionData.isLoading}
	{@render empty({
		title: m['foodDiary.searching'](),
		description: m['foodDiary.searchingDescription'](),
		icon: Spinner
	})}
{:else if searchNutritionData.data?.pages[0]?.length === 0}
	{@render empty({
		title: m['foodDiary.noFoodsFound'](),
		description: compact
			? m['foodDiary.noDatabaseMatches']()
			: m['foodDiary.noFoodsFoundDescription'](),
		icon: SearchIcon
	})}
{:else}
	<InfiniteLoader {loaderState} triggerLoad={loadMore}>
		<div class="flex flex-col gap-2">
			{#each searchNutritionData.data?.pages.flatMap((page) => page) as food (food.id)}
				{@render row(food)}
			{/each}
		</div>

		{#snippet loading()}
			<div class="flex items-center justify-center py-4">
				<Spinner />
			</div>
		{/snippet}

		<!-- The list itself shows the end; the loader's default texts are English-only. -->
		{#snippet noResults()}{/snippet}
		{#snippet noData()}{/snippet}

		{#snippet error(retry)}
			<div class="flex flex-col items-center justify-center gap-2 py-4">
				<p>{m['foodDiary.errorLoadingFoods']()}</p>
				<Button onclick={retry} variant="outline">{m['common.retry']()}</Button>
			</div>
		{/snippet}
	</InfiniteLoader>
{/if}
