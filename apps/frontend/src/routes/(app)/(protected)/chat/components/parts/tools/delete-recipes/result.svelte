<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatNumber } from '#lib/format.js';
	import { CheckIcon } from '@lucide/svelte';
	import type { MyUITools } from '@myfit/api';

	type Props = { deleted: MyUITools['deleteRecipes']['output']['deleted'] };
	let { deleted }: Props = $props();
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{m['chat.deleteRecipesTitle']()}</Card.Title>
		<Card.Action>
			<Badge variant="secondary"><CheckIcon /> {m['chat.recipesDeleted']()}</Badge>
		</Card.Action>
	</Card.Header>
	<Card.Content>
		<Table.Root class="text-xs">
			<Table.Body>
				{#each deleted as recipe, index (index)}
					<Table.Row class="text-muted-foreground line-through">
						<Table.Cell class="max-w-48 truncate py-1.5">{recipe.name}</Table.Cell>
						<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
							{`${formatNumber(recipe.kcal)} kcal`}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Content>
</Card.Root>
