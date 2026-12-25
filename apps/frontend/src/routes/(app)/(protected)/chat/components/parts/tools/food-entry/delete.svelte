<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { useDeleteFoodEntries } from '#lib/features/food-diary/food-entry/mutations/delete-many.js';
	import {
		findEntriesToDelete,
		summarize
	} from '#lib/features/assistant/tools/food-entry/delete.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { settle } from '#lib/features/assistant/tools/_common/settle.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ProposalCard from '../_common/proposal-card.svelte';
	import ResultCard from '../_common/result-card.svelte';
	import ToolStates from '../_common/tool-states.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'deleteFoodEntries'>; active: boolean } = $props();

	const context = getChatPageContext();
	const deleteFoodEntries = useDeleteFoodEntries();

	async function confirm(found: Awaited<ReturnType<typeof findEntriesToDelete>>) {
		let deleted;
		try {
			deleted = await deleteFoodEntries.mutateAsync({
				userId: context.session.userId,
				ids: found.entries.map(({ id }) => id)
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const { done, notFound } = settle(found.entries, deleted, found.notFound);
		await context.session.answer({
			tool: 'deleteFoodEntries',
			toolCallId: part.toolCallId,
			output: { deleted: done.map(summarize), cancelled: false, notFound }
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'deleteFoodEntries',
			toolCallId: part.toolCallId,
			output: { deleted: [], cancelled: true, notFound: [] }
		});
	}
</script>

<ToolStates
	{part}
	{active}
	find={({ ids }) => findEntriesToDelete(context.session.userId, ids)}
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
				pending={deleteFoodEntries.isPending}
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
									{#if entry.meal}
										<span class="block font-normal text-muted-foreground">{entry.meal}</span>
									{/if}
								</Table.Cell>
								<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
									{formatAmount(entry.quantityG)} g
									<span class="block text-muted-foreground">{formatNumber(entry.kcal)} kcal</span>
								</Table.Cell>
								<Table.Cell class="py-1.5 text-end text-muted-foreground">
									{whenLabel(entry.eatenAt)}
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
				{@const eatenAt = parseLocalDateTime(`${entry.date}T${entry.time}`)}
				<Table.Row class="text-muted-foreground line-through">
					<Table.Cell class="max-w-32 truncate py-1.5">{entry.name}</Table.Cell>
					<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
						{formatAmount(entry.quantityG)} g
					</Table.Cell>
					<Table.Cell class="py-1.5 text-end">{eatenAt && whenLabel(eatenAt)}</Table.Cell>
				</Table.Row>
			{/each}
		</ResultCard>
	{/snippet}
</ToolStates>
