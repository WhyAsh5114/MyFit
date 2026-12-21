<script lang="ts">
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { ChevronDownIcon } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { formatNumber, round } from '#lib/format.js';
	import { macrosFor } from '#lib/domain/nutrition/portion.js';
	import MacrosPieChart from '#lib/components/food/macros-pie-chart.svelte';
	import { foodDetail } from '#lib/components/food/food-detail.js';
	import type { RecipeIngredientSchema } from '#lib/features/food-diary/recipe/model/schema.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		ingredient: RecipeIngredientSchema;
		/** The food's part of the recipe's calories, 0 to 1. Left out when it is the only food. */
		share?: number;
		/** A new amount in grams, or a new unit to show it in. */
		onchange: (changes: Pick<RecipeIngredientSchema, 'quantityG' | 'preferredUnit'>) => void;
		onremove: () => void;
		/** Whether the row is open. Closed rows stay in the page, hidden. */
		open: boolean;
		/** Closes the row. */
		ondone: () => void;
		invalid: boolean;
	};
	let { ingredient, share, onchange, onremove, open, ondone, invalid }: Props = $props();

	const macros = $derived(macrosFor(ingredient, ingredient.quantityG));

	const unitLabel = (unit: 'g' | 'serving') =>
		unit === 'g' ? m['foodDiary.unitGrams']() : m['foodDiary.unitServing']();

	const servingQuantity = $derived(
		ingredient.servingSize && ingredient.servingQuantity ? ingredient.servingQuantity : null
	);
	const unit = $derived(servingQuantity ? ingredient.preferredUnit : 'g');
	const shown = $derived(
		unit === 'serving' && servingQuantity
			? round(ingredient.quantityG / servingQuantity)
			: round(ingredient.quantityG)
	);

	function handleInput(e: Event & { currentTarget: HTMLInputElement }) {
		const value = e.currentTarget.valueAsNumber;
		const amount = Number.isFinite(value) && value > 0 ? value : 0;
		const quantityG = unit === 'serving' && servingQuantity ? amount * servingQuantity : amount;
		onchange({ quantityG, preferredUnit: ingredient.preferredUnit });
	}
</script>

{#snippet gram(letter: string, color: string, grams: number)}
	<span><span class={color}>{letter}</span> {formatNumber(grams)}g</span>
{/snippet}

<!-- A card per food, which opens in place to change the amount or remove the food. -->
<Accordion.Item
	value={ingredient.id}
	class={cn('relative overflow-hidden rounded-lg border bg-card shadow-sm', {
		'border-destructive': invalid
	})}
>
	<Accordion.Trigger class="items-center gap-3 py-3 ps-3 pe-3 hover:no-underline">
		<!-- The ring and the percentage are pictures; the hidden text below says the share in words. -->
		<span aria-hidden="true" class="shrink-0">
			<MacrosPieChart
				compact
				{share}
				carbs={macros.carbsG}
				fat={macros.fatG}
				protein={macros.proteinG}
				kcal={macros.kcal}
			/>
		</span>
		<span class="flex min-w-0 grow flex-col gap-0.5">
			<span class="truncate">{ingredient.productName}</span>
			<span class="truncate text-xs font-normal text-muted-foreground tabular-nums">
				{foodDetail(ingredient)}
			</span>
			{#if share !== undefined}
				<span class="sr-only">
					{m['foodDiary.recipes.shareOfCalories']({ percent: Math.round(share * 100) })}
				</span>
			{/if}
		</span>
		{#if share !== undefined}
			<span aria-hidden="true" class="shrink-0 text-sm tabular-nums">
				{Math.round(share * 100)}%
			</span>
		{/if}
	</Accordion.Trigger>
	<Accordion.Content class="flex flex-col gap-3 px-3 pb-3">
		<div class="flex gap-3 text-xs text-muted-foreground tabular-nums">
			{@render gram('C', 'text-chart-carbs', macros.carbsG)}
			{@render gram('F', 'text-chart-fat', macros.fatG)}
			{@render gram('P', 'text-chart-protein', macros.proteinG)}
		</div>
		<InputGroup.Root class={cn({ 'border-destructive': invalid })}>
			<InputGroup.Input
				type="number"
				inputmode="decimal"
				step={0.01}
				class="tabular-nums"
				aria-label={m['foodDiary.recipes.amountOf']({ name: ingredient.productName })}
				aria-invalid={invalid}
				value={shown}
				oninput={handleInput}
				{@attach (input) => {
					if (open) input.focus();
				}}
			/>
			<InputGroup.Addon align="inline-end">
				{#if servingQuantity}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<InputGroup.Button
									{...props}
									variant="ghost"
									class="pe-1.5! text-xs"
									aria-label={m['foodDiary.metrics.unit']()}
								>
									{unitLabel(unit)}
									<ChevronDownIcon class="size-3" />
								</InputGroup.Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end">
							<DropdownMenu.Item
								onclick={() => onchange({ quantityG: ingredient.quantityG, preferredUnit: 'g' })}
							>
								{unitLabel('g')}
							</DropdownMenu.Item>
							<DropdownMenu.Item
								onclick={() =>
									onchange({ quantityG: ingredient.quantityG, preferredUnit: 'serving' })}
							>
								{unitLabel('serving')}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{:else}
					{unitLabel('g')}
				{/if}
			</InputGroup.Addon>
		</InputGroup.Root>
		<div class="grid grid-cols-2 gap-2">
			<Button
				type="button"
				variant="outline"
				class="text-destructive"
				aria-label={m['foodDiary.recipes.removeFood']({ name: ingredient.productName })}
				onclick={onremove}
			>
				{m['foodDiary.recipes.remove']()}
			</Button>
			<Button type="button" onclick={ondone}>{m['common.done']()}</Button>
		</div>
	</Accordion.Content>
</Accordion.Item>
