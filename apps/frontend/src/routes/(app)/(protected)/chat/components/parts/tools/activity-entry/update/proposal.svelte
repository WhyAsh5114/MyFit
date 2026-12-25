<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { useUpdateActivityEntries } from '#lib/features/food-diary/activity-entry/mutations/update-many.js';
	import { XIcon } from '@lucide/svelte';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { summarizeActivity } from '#lib/features/assistant/tools/activity-entry/delete.js';
	import type { PlannedActivityUpdate } from '#lib/features/assistant/tools/activity-entry/update.js';
	import { changesOf } from './changes.js';

	type Props = {
		toolCallId: string;
		planned: { updates: PlannedActivityUpdate[]; notFound: string[] };
		/** The user typed something else instead of choosing, so the card no longer asks. */
		skipped: boolean;
	};
	let { toolCallId, planned, skipped }: Props = $props();

	const context = getChatPageContext();
	const updateActivityEntries = useUpdateActivityEntries();

	async function confirm() {
		const changing = planned.updates.filter((u) => Object.keys(u.changes).length > 0);
		let updated;
		try {
			updated = await updateActivityEntries.mutateAsync({
				userId: context.session.userId,
				changes: changing.map((u) => ({ id: u.id, data: u.changes }))
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const ids = new Set(updated.map((entry) => entry.id));
		await context.session.answer({
			tool: 'updateActivityEntries',
			toolCallId,
			output: {
				// Entries the edit left as they were count as updated: they are what the user wanted.
				updated: planned.updates
					.filter((u) => ids.has(u.id) || !changing.includes(u))
					.map((u) => summarizeActivity(u.after)),
				cancelled: false,
				// Including any another write removed while the card was open.
				notFound: [...planned.notFound, ...changing.filter((u) => !ids.has(u.id)).map((u) => u.id)]
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'updateActivityEntries',
			toolCallId,
			output: { updated: [], cancelled: true, notFound: [] }
		});
	}
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{m['chat.updateEntriesTitle']()}</Card.Title>
		<Card.Description>{m['chat.updateEntriesHint']()}</Card.Description>
		{#if skipped}
			<Card.Action>
				<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
		<Table.Root class="text-xs">
			{#each planned.updates as update (update.id)}
				<Table.Header>
					<Table.Row>
						<Table.Head colspan={3} class="h-8 truncate font-medium text-foreground">
							{update.before.name}
						</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each changesOf(update) as row (row.label)}
						<Table.Row>
							<Table.Cell class="py-1 text-muted-foreground">{row.label}</Table.Cell>
							<Table.Cell class="py-1 text-muted-foreground tabular-nums line-through">
								{row.before}
							</Table.Cell>
							<Table.Cell class="py-1 font-medium tabular-nums">{row.after}</Table.Cell>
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
	</Card.Content>
	{#if !skipped}
		<Card.Footer class="grid grid-cols-2 gap-2">
			<Button
				variant="outline"
				class="min-h-11"
				disabled={updateActivityEntries.isPending}
				onclick={cancel}
			>
				{m['common.cancel']()}
			</Button>
			<Button class="min-h-11" disabled={updateActivityEntries.isPending} onclick={confirm}>
				{#if updateActivityEntries.isPending}
					<Spinner />
				{:else}
					{m['chat.updateEntries']({ count: planned.updates.length })}
				{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
