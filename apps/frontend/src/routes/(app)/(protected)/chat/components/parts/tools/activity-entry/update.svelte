<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { useUpdateActivityEntries } from '#lib/features/food-diary/activity-entry/mutations/update-many.js';
	import { summarizeActivity } from '#lib/features/assistant/tools/activity-entry/delete.js';
	import { planActivityUpdates } from '#lib/features/assistant/tools/activity-entry/update.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { settle } from '#lib/features/assistant/tools/_common/settle.js';
	import { formatNumber } from '#lib/format.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ChangesTable from '../_common/changes-table.svelte';
	import ProposalCard from '../_common/proposal-card.svelte';
	import ResultCard from '../_common/result-card.svelte';
	import ToolStates from '../_common/tool-states.svelte';
	import type { ToolPart } from '../tool-part.js';
	import { changesOf } from './changes.js';

	const { part, active }: { part: ToolPart<'updateActivityEntries'>; active: boolean } = $props();

	const context = getChatPageContext();
	const updateActivityEntries = useUpdateActivityEntries();

	async function confirm(planned: Awaited<ReturnType<typeof planActivityUpdates>>) {
		const changing = planned.updates.filter((update) => Object.keys(update.changes).length > 0);
		// Entries the edit leaves as they were count as updated: they are what the user wanted.
		const unchanged = planned.updates.filter((update) => !changing.includes(update));
		let updated;
		try {
			updated = await updateActivityEntries.mutateAsync({
				userId: context.session.userId,
				changes: changing.map((update) => ({ id: update.id, data: update.changes }))
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const { done, notFound } = settle(
			planned.updates,
			[...updated, ...unchanged],
			planned.notFound
		);
		await context.session.answer({
			tool: 'updateActivityEntries',
			toolCallId: part.toolCallId,
			output: {
				updated: done.map((update) => summarizeActivity(update.after)),
				cancelled: false,
				notFound
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'updateActivityEntries',
			toolCallId: part.toolCallId,
			output: { updated: [], cancelled: true, notFound: [] }
		});
	}
</script>

<ToolStates
	{part}
	{active}
	find={({ edits }) => planActivityUpdates(context.session.userId, edits)}
	isDone={(output) => output.updated.length > 0}
	text={{
		finding: m['chat.findingEntries'](),
		cancelled: m['chat.updateEntriesCancelled'](),
		notFound: m['chat.noEntriesFound'](),
		failed: m['chat.deleteEntriesFailed']()
	}}
>
	{#snippet proposal(planned, skipped)}
		{#if planned.updates.length > 0}
			<ProposalCard
				title={m['chat.updateEntriesTitle']()}
				description={m['chat.updateEntriesHint']()}
				confirmLabel={m['chat.updateEntries']({ count: planned.updates.length })}
				pending={updateActivityEntries.isPending}
				{skipped}
				onconfirm={() => confirm(planned)}
				oncancel={cancel}
			>
				<ChangesTable
					updates={planned.updates.map((update) => ({
						id: update.id,
						name: update.before.name,
						changes: changesOf(update)
					}))}
				/>
			</ProposalCard>
		{/if}
	{/snippet}

	{#snippet result(output)}
		<ResultCard title={m['chat.updateEntriesTitle']()} badge={m['chat.entriesUpdated']()}>
			{#each output.updated as entry, index (index)}
				{@const performedAt = parseLocalDateTime(`${entry.date}T${entry.time}`)}
				<Table.Row>
					<Table.Cell class="max-w-32 truncate py-1.5 font-medium">
						{entry.name}
					</Table.Cell>
					<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
						{formatNumber(entry.calories)} kcal
					</Table.Cell>
					<Table.Cell class="py-1.5 text-end text-muted-foreground">
						{performedAt && whenLabel(performedAt)}
					</Table.Cell>
				</Table.Row>
			{/each}
		</ResultCard>
	{/snippet}
</ToolStates>
