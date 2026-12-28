<script lang="ts">
	import { formatAmount, formatNumber, round } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { forQuantity, totalMacros } from '#lib/domain/nutrition/portion.js';
	import { servingName } from '#lib/components/food/food-detail.js';
	import { amountOf, unitOf } from '#lib/domain/nutrition/serving.js';
	import type { FoodEntryWithMeal, Row } from '@myfit/shared/client';
	import * as Item from '#lib/components/ui/item/index.js';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { cn } from '#lib/utils.js';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import EntryGroup from './entry-group.svelte';

	let { foodEntries, meals = [] }: { foodEntries?: FoodEntryWithMeal[]; meals?: Row<'Meal'>[] } =
		$props();

	function groupedFoodEntriesByMeal(foodEntries?: FoodEntryWithMeal[]) {
		const groups: { meal: Row<'Meal'> | null; mealLabel: string; entries: FoodEntryWithMeal[] }[] =
			meals.map((meal) => ({
				meal,
				mealLabel: meal.name,
				entries: []
			}));

		// An account without meals still needs somewhere to add food from.
		const noMeal = m['foodDiary.noMealFilter']();
		if (groups.length === 0) groups.push({ meal: null, mealLabel: noMeal, entries: [] });

		for (const entry of foodEntries ?? []) {
			const mealLabel = entry.meal?.name ?? noMeal;
			const existingGroup = groups.find((g) => g.mealLabel === mealLabel);

			if (existingGroup) {
				existingGroup.entries.push(entry);
			} else {
				groups.push({
					meal: entry.meal,
					mealLabel,
					entries: [entry]
				});
			}
		}

		return groups;
	}
</script>

<div class="flex flex-col gap-2">
	{#each groupedFoodEntriesByMeal(foodEntries) as group (group.mealLabel)}
		{@const total = totalMacros(group.entries)}
		<EntryGroup
			id={group.mealLabel}
			title={group.mealLabel}
			kcal={total.kcal}
			entryIds={group.entries.map((entry) => entry.id)}
			addHref={resolve(`food-diary/${page.params.date}/add-food?meal-id=${group.meal?.id ?? ''}`)}
			addLabel={
				group.meal ? m['foodDiary.addFoodTo']({ meal: group.mealLabel }) : m['foodDiary.addFood']()
			}
		>
			{#snippet details()}
				<!-- Each letter sits close to its amount, with more room between macros. -->
				{@render gram('C', 'text-chart-carbs', total.carbsG)}
				{@render gram('F', 'text-chart-fat', total.fatG)}
				{@render gram('P', 'text-chart-protein', total.proteinG)}
			{/snippet}
			{#each group.entries as foodEntry (foodEntry.id)}
				<Item.Root
					class={cn('rounded-none border-0 border-t border-border py-3 last:rounded-b-lg', {
						'animate-highlight': isRecentChange(foodEntry.id)
					})}
				>
					{#snippet child({ props })}
						<a
							href={resolve(`food-diary/${page.params.date}/edit-food/${foodEntry.id}`)}
							{...props}
							{@attach revealIfRecent(foodEntry.id)}
						>
							<Item.Content>
								<Item.Title class="flex w-full">
									{foodEntry.productName}
									<p
										class="ml-auto font-normal whitespace-nowrap text-muted-foreground tabular-nums"
									>
										<!-- The meal's total carries the unit. -->
										{formatNumber(forQuantity(foodEntry.energyKcal_100g, foodEntry.quantityG))}
									</p>
								</Item.Title>
								<Item.Description class="flex w-full text-xs tabular-nums">
									{#if unitOf(foodEntry) === 'serving'}
										{@const servings = round(amountOf(foodEntry))}
										{#if servings !== 1}
											{servings} •
										{/if}
										{servingName(foodEntry)}
									{:else}
										{formatAmount(foodEntry.quantityG)} g
									{/if}
								</Item.Description>
							</Item.Content>
						</a>
					{/snippet}
				</Item.Root>
			{/each}
		</EntryGroup>
	{/each}
</div>

{#snippet gram(letter: string, color: string, grams: number)}
	<span class="flex gap-1">
		<span class={color}>{letter}</span>
		{formatNumber(grams)}g
	</span>
{/snippet}
