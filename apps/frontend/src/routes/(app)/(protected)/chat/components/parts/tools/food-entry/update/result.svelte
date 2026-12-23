<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { CheckIcon } from '@lucide/svelte';
	import type { MyUITools } from '@myfit/api';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount } from '#lib/format.js';

	type Props = { updated: MyUITools['updateFoodEntries']['output']['updated'] };
	let { updated }: Props = $props();
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{m['chat.updateEntriesTitle']()}</Card.Title>
		<Card.Action>
			<Badge variant="secondary"><CheckIcon /> {m['chat.entriesUpdated']()}</Badge>
		</Card.Action>
	</Card.Header>
	<Card.Content>
		<Table.Root class="text-xs">
			<Table.Body>
				{#each updated as entry, index (index)}
					{@const eatenAt = parseLocalDateTime(`${entry.date}T${entry.time}`)}
					<Table.Row>
						<Table.Cell class="max-w-32 truncate py-1.5 font-medium">
							{entry.name}
							{#if entry.meal}
								<span class="block font-normal text-muted-foreground">{entry.meal}</span>
							{/if}
						</Table.Cell>
						<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
							{formatAmount(entry.quantityG)} g
						</Table.Cell>
						<Table.Cell class="py-1.5 text-end text-muted-foreground">
							{eatenAt && whenLabel(eatenAt)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Content>
</Card.Root>
