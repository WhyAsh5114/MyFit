<script lang="ts">
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Debounced } from 'runed';
	import type { Row } from '@myfit/shared/client';
	import { m } from '#lib/paraglide/messages.js';
	import FoodRow from '#lib/components/food/food-row.svelte';
	import FoodSearchResults from '#lib/components/food/food-search-results.svelte';
	import { foodDetail } from '#lib/components/food/food-detail.js';
	import DatabaseFoodRow from './database-food-row.svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { matchesHistorySearch, type HistoryFood } from '#lib/domain/food-history/rank.js';
	import {
		pickedIngredientId,
		pickerFoodKey,
		type PickerFood
	} from '#lib/features/food-diary/recipe/picked-foods.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { foodEntryToIngredient } from '#lib/features/food-diary/recipe/model/mapper.js';
	import type { RecipeIngredientSchema } from '#lib/features/food-diary/recipe/model/schema.js';

	type Props = {
		/** The user's foods, most likely first, as Add food lists them. */
		history: HistoryFood<Row<'FoodEntry'>>[];
		/** The recipe's foods so far, to mark the ones already in it. */
		ingredients: RecipeIngredientSchema[];
		onadd: (ingredient: RecipeIngredientSchema) => void;
		onremove: (id: string) => void;
	};
	let { history, ingredients, onadd, onremove }: Props = $props();

	/** As on Add food: enough of your foods to scroll through, and a few matches while typing. */
	const HISTORY_ROWS = 50;
	const HISTORY_MATCHES = 3;

	// A sub-form of the recipe: Back closes only this sheet, so the recipe keeps what was typed
	// (DESIGN.md → Surfaces).
	const picker = new HistoryOverlay('recipe-foods');

	let search = $state('');
	const debounced = new Debounced(() => search, 500);
	const typed = $derived(search.trim());
	const query = $derived(debounced.current.trim());

	const yourFoods = $derived.by(() => {
		if (typed.length === 0) return history.slice(0, HISTORY_ROWS);
		return history
			.filter((food) => matchesHistorySearch(food.latest, typed))
			.slice(0, HISTORY_MATCHES);
	});

	/** Each row added here, by its stable id, and the ingredient it made. */
	const picks = new SvelteMap<string, string>();
	const pickedId = (food: PickerFood) => pickedIngredientId(food, picks, ingredients);

	function add(food: PickerFood, ingredient: RecipeIngredientSchema) {
		picks.set(pickerFoodKey(food), ingredient.id);
		onadd(ingredient);
	}

	function remove(food: PickerFood, id: string) {
		picks.delete(pickerFoodKey(food));
		onremove(id);
	}

	const label = (name: string, selected: boolean) =>
		selected
			? m['foodDiary.recipes.removeFood']({ name })
			: m['foodDiary.recipes.addFood']({ name });
</script>

<Sheet.Root bind:open={() => picker.open, (open) => (picker.open = open)}>
	<Sheet.Trigger>
		{#snippet child({ props })}
			<Button type="button" variant="secondary" class="w-full" {...props}>
				<PlusIcon />
				{m['foodDiary.recipes.addFoods']()}
			</Button>
		{/snippet}
	</Sheet.Trigger>
	<Sheet.Content class="data-[side=right]:w-5/6 data-[side=right]:sm:max-w-lg">
		<Sheet.Header>
			<Sheet.Title>{m['foodDiary.recipes.addFoods']()}</Sheet.Title>
			<Sheet.Description>{m['foodDiary.recipes.addFoodsDescription']()}</Sheet.Description>
			<InputGroup.Root>
				<InputGroup.Addon>
					<SearchIcon />
				</InputGroup.Addon>
				<InputGroup.Input
					type="text"
					placeholder={m['foodDiary.searchPlaceholder']()}
					aria-label={m['foodDiary.searchForFoods']()}
					bind:value={search}
				/>
			</InputGroup.Root>
		</Sheet.Header>
		<ScrollArea
			type="scroll"
			class="min-h-0 flex-1"
			viewportClass="scroll-fade-y *:flex *:flex-col *:gap-2 *:px-4"
		>
			{#if yourFoods.length > 0}
				<h3 class="text-sm font-medium text-muted-foreground">{m['foodDiary.yourFoods']()}</h3>
				{#each yourFoods as food (food.key)}
					{@const row = { history: food.key }}
					{@const id = pickedId(row)}
					<FoodRow
						name={food.latest.productName}
						detail={foodDetail(food.latest)}
						action={{
							label: label(food.latest.productName, !!id),
							onclick: () => (id ? remove(row, id) : add(row, foodEntryToIngredient(food.latest)))
						}}
						selected={!!id}
					/>
				{/each}
			{:else if typed.length === 0}
				<Empty.Root>
					<Empty.Header>
						<Empty.Media variant="icon">
							<SearchIcon />
						</Empty.Media>
						<Empty.Title>{m['foodDiary.searchFoodsEmpty']()}</Empty.Title>
						<Empty.Description>
							{m['foodDiary.recipes.searchFoodsEmptyDescription']()}
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{/if}

			{#if typed.length > 0 && query.length > 0}
				{#if yourFoods.length > 0}
					<h3 class="mt-2 text-sm font-medium text-muted-foreground">
						{m['foodDiary.foodDatabase']()}
					</h3>
				{/if}
				<FoodSearchResults search={query} compact={yourFoods.length > 0}>
					{#snippet row(food)}
						{@const row = { database: food.id }}
						{@const id = pickedId(row)}
						<DatabaseFoodRow
							{food}
							label={label(food.productName, !!id)}
							selected={!!id}
							onadd={(ingredient) => add(row, ingredient)}
							onremove={() => id && remove(row, id)}
						/>
					{/snippet}
				</FoodSearchResults>
			{/if}
		</ScrollArea>
		<Sheet.Footer>
			<Button type="button" onclick={() => (picker.open = false)}>{m['common.done']()}</Button>
		</Sheet.Footer>
	</Sheet.Content>
</Sheet.Root>
