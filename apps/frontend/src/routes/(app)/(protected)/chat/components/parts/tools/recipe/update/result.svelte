<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { MyUITools } from '@myfit/api';

	type Props = { recipe: NonNullable<MyUITools['updateRecipe']['output']['recipe']> };
	let { recipe }: Props = $props();
</script>

{#snippet gram(letter: string, color: string, grams: number)}
	<span><strong class={color}>{letter}</strong> {`${formatAmount(grams)} g`}</span>
{/snippet}

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{recipe.name}</Card.Title>
		<Card.Description>
			<span class="tabular-nums">{`${formatNumber(recipe.kcal)} kcal`}</span>
			{#if recipe.foods.length > 0}
				· {recipe.foods.join(', ')}
			{/if}
		</Card.Description>
		<Card.Action>
			<Badge variant="secondary"><CheckIcon /> {m['chat.recipeUpdated']()}</Badge>
		</Card.Action>
	</Card.Header>
	<Card.Content>
		<div class="flex flex-wrap gap-3 text-xs text-muted-foreground tabular-nums">
			{@render gram('C', 'text-chart-carbs', recipe.carbsG)}
			{@render gram('F', 'text-chart-fat', recipe.fatG)}
			{@render gram('P', 'text-chart-protein', recipe.proteinG)}
		</div>
	</Card.Content>
</Card.Root>
