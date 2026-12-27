<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount } from '#lib/format.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { MyUITools } from '@myfit/api';
	import FoodsTable from './foods-table.svelte';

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
			{[
				m['chat.recipePortions']({ portions: formatAmount(portions) }),
				eatenAt && whenLabel(eatenAt),
				output.meal
			]
				.filter(Boolean)
				.join(' · ')}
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
			<FoodsTable foods={output.foods} />
		</Card.Content>
	{/if}
</Card.Root>
