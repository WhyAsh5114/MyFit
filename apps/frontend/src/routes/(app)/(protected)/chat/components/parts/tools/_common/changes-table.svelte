<!--
	@component
	The old and new values of each entry an update changes.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import type { Change } from './change.js';

	type Props = { updates: { id: string; name: string; changes: Change[] }[] };
	const { updates }: Props = $props();
</script>

<Table.Root class="text-xs">
	{#each updates as update (update.id)}
		<Table.Header>
			<Table.Row>
				<Table.Head colspan={3} class="h-8 truncate font-medium text-foreground">
					{update.name}
				</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each update.changes as change (change.label)}
				<Table.Row>
					<Table.Cell class="py-1 text-muted-foreground">{change.label}</Table.Cell>
					<Table.Cell class="py-1 text-muted-foreground tabular-nums line-through">
						{change.before}
					</Table.Cell>
					<Table.Cell class="py-1 font-medium tabular-nums">{change.after}</Table.Cell>
				</Table.Row>
			{:else}
				<Table.Row>
					<Table.Cell colspan={3} class="py-1 text-muted-foreground">
						{m['chat.noChanges']()}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	{/each}
</Table.Root>
