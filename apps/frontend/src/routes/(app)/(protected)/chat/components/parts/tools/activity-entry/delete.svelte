<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { useDeleteActivityEntries } from '#lib/features/food-diary/activity-entry/mutations/delete-many.js';
	import {
		findActivitiesToDelete,
		summarizeActivity
	} from '#lib/features/assistant/tools/activity-entry/delete.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { settle } from '#lib/features/assistant/tools/_common/settle.js';
	import { formatNumber } from '#lib/format.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ProposalCard from '../_common/proposal-card.svelte';
	import ResultCard from '../_common/result-card.svelte';
	import ToolStates from '../_common/tool-states.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'deleteActivityEntries'>; active: boolean } = $props();

	const context = getChatPageContext();
	const deleteActivityEntries = useDeleteActivityEntries();

	async function confirm(found: Awaited<ReturnType<typeof findActivitiesToDelete>>) {
		let deleted;
		try {
			deleted = await deleteActivityEntries.mutateAsync({
				userId: context.session.userId,
				ids: found.entries.map(({ id }) => id)
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const { done, notFound } = settle(found.entries, deleted, found.notFound);
		await context.session.answer({
			tool: 'deleteActivityEntries',
			toolCallId: part.toolCallId,
			output: { deleted: done.map(summarizeActivity), cancelled: false, notFound }
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'deleteActivityEntries',
			toolCallId: part.toolCallId,
			output: { deleted: [], cancelled: true, notFound: [] }
		});
	}
</script>

<ToolStates
	{part}
	{active}
	find={({ ids }) => findActivitiesToDelete(context.session.userId, ids)}
	isDone={(output) => output.deleted.length > 0}
	text={{
		finding: m['chat.findingEntries'](),
		cancelled: m['chat.deleteEntriesCancelled'](),
		notFound: m['chat.noEntriesFound'](),
		failed: m['chat.deleteEntriesFailed']()
	}}
>
	{#snippet proposal(found, skipped)}
		{#if found.entries.length > 0}
			<ProposalCard
				title={m['chat.deleteEntriesTitle']()}
				description={m['chat.deleteEntriesHint']()}
				confirmLabel={m['chat.deleteEntries']({ count: found.entries.length })}
				destructive
				pending={deleteActivityEntries.isPending}
				{skipped}
				onconfirm={() => confirm(found)}
				oncancel={cancel}
			>
				<Table.Root class="text-xs">
					<Table.Body>
						{#each found.entries as entry (entry.id)}
							<Table.Row>
								<Table.Cell class="max-w-32 truncate py-1.5 font-medium">
									{entry.name}
								</Table.Cell>
								<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
									{formatNumber(entry.calories)} kcal
								</Table.Cell>
								<Table.Cell class="py-1.5 text-end text-muted-foreground">
									{whenLabel(entry.performedAt)}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</ProposalCard>
		{/if}
	{/snippet}

	{#snippet result(output)}
		<ResultCard title={m['chat.deleteEntriesTitle']()} badge={m['chat.entriesDeleted']()}>
			{#each output.deleted as entry, index (index)}
				{@const performedAt = parseLocalDateTime(`${entry.date}T${entry.time}`)}
				<Table.Row class="text-muted-foreground line-through">
					<Table.Cell class="max-w-32 truncate py-1.5">{entry.name}</Table.Cell>
					<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
						{formatNumber(entry.calories)} kcal
					</Table.Cell>
					<Table.Cell class="py-1.5 text-end">{performedAt && whenLabel(performedAt)}</Table.Cell>
				</Table.Row>
			{/each}
		</ResultCard>
	{/snippet}
</ToolStates>
