<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { useDeleteFoodEntries } from '#lib/features/food-diary/food-entry/mutations/delete-many.js';
	import { XIcon } from '@lucide/svelte';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import {
		summarize,
		type findEntriesToDelete
	} from '#lib/features/assistant/tools/food-entry/delete.js';
	import { whenLabel } from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount, formatNumber } from '#lib/format.js';

	type Props = {
		toolCallId: string;
		found: Awaited<ReturnType<typeof findEntriesToDelete>>;
		/** The user typed something else instead of choosing, so the card no longer asks. */
		skipped: boolean;
	};
	let { toolCallId, found, skipped }: Props = $props();

	const context = getChatPageContext();
	const deleteFoodEntries = useDeleteFoodEntries();

	async function confirm() {
		let deleted;
		try {
			deleted = await deleteFoodEntries.mutateAsync({
				userId: context.session.userId,
				ids: found.entries.map((entry) => entry.id)
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const ids = new Set(deleted.map((entry) => entry.id));
		await context.session.answer({
			tool: 'deleteFoodEntries',
			toolCallId,
			output: {
				deleted: found.entries.filter((entry) => ids.has(entry.id)).map(summarize),
				cancelled: false,
				// Including any another write removed while the card was open.
				notFound: [
					...found.notFound,
					...found.entries.filter((e) => !ids.has(e.id)).map((e) => e.id)
				]
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'deleteFoodEntries',
			toolCallId,
			output: { deleted: [], cancelled: true, notFound: [] }
		});
	}
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{m['chat.deleteEntriesTitle']()}</Card.Title>
		<Card.Description>{m['chat.deleteEntriesHint']()}</Card.Description>
		{#if skipped}
			<Card.Action>
				<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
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
	</Card.Content>
	{#if !skipped}
		<Card.Footer class="grid grid-cols-2 gap-2">
			<Button
				variant="outline"
				class="min-h-11"
				disabled={deleteFoodEntries.isPending}
				onclick={cancel}
			>
				{m['common.cancel']()}
			</Button>
			<Button
				variant="destructive"
				class="min-h-11"
				disabled={deleteFoodEntries.isPending}
				onclick={confirm}
			>
				{#if deleteFoodEntries.isPending}
					<Spinner />
				{:else}
					{m['chat.deleteEntries']({ count: found.entries.length })}
				{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
