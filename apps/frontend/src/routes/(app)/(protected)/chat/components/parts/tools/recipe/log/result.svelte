<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { MyUITools } from '@myfit/api';

	type Props = {
		input: MyUITools['logRecipe']['input'];
		output: MyUITools['logRecipe']['output'];
	};
	let { input, output }: Props = $props();

	const eatenAt = $derived(parseLocalDateTime(input.eatenAt));
	const portions = $derived(output.portions ?? input.portions ?? 1);
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{output.recipeName ?? ''}</Card.Title>
		<Card.Description>
			<span class="tabular-nums">
				{m['chat.recipePortions']({ portions: formatAmount(portions) })}
			</span>
			{#if eatenAt}
				· <span class="tabular-nums">{whenLabel(eatenAt)}</span>
			{/if}
			{#if output.meal}
				· {output.meal}
			{/if}
		</Card.Description>
		<Card.Action>
			<Badge variant="secondary"><CheckIcon /> {m['chat.logged']()}</Badge>
		</Card.Action>
	</Card.Header>
	{#if output.totals}
		<Card.Content>
			<FoodCard
				food={{
					productName: output.recipeName ?? '',
					brands: null,
					energyKcal_100g: output.totals.kcal,
					carbohydratesG_100g: output.totals.carbsG,
					fatG_100g: output.totals.fatG,
					proteinsG_100g: output.totals.proteinG
				}}
				quantityG={100}
			/>
		</Card.Content>
	{/if}
	{#if output.foods.length > 0}
		<Card.Content>
			<Table.Root class="text-xs">
				<Table.Body>
					{#each output.foods as food, index (index)}
						<Table.Row>
							<Table.Cell class="max-w-48 truncate py-1.5 font-medium">{food.name}</Table.Cell>
							<Table.Cell
								class="py-1.5 text-end whitespace-nowrap text-muted-foreground tabular-nums"
							>
								{`${formatNumber(food.kcal)} kcal · ${formatAmount(food.quantityG)} g`}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	{/if}
</Card.Root>
