<!--
	@component
	The foods of a recipe in the amounts logged, before and after the user confirms.
-->
<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import type { MyUITools } from '@myfit/api';

	const { foods }: { foods: MyUITools['logRecipe']['output']['foods'] } = $props();
</script>

<Table.Root class="text-xs">
	<Table.Body>
		{#each foods as food, index (index)}
			<Table.Row>
				<Table.Cell class="max-w-48 truncate py-1.5 font-medium">{food.name}</Table.Cell>
				<Table.Cell class="py-1.5 text-end whitespace-nowrap text-muted-foreground tabular-nums">
					{`${formatNumber(food.kcal)} kcal · ${formatAmount(food.quantityG)} g`}
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
