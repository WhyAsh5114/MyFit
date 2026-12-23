<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { SearchXIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { findEntriesToDelete } from '#lib/features/assistant/tools/food-entry/delete.js';
	import DeleteEntriesProposal from './proposal.svelte';
	import DeleteEntriesResult from './result.svelte';

	type DeleteFoodEntriesPart = Extract<
		MyUIMessage['parts'][number],
		{ type: 'tool-deleteFoodEntries' }
	>;
	const { part, active }: { part: DeleteFoodEntriesPart; active: boolean } = $props();

	const context = getChatPageContext();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	/** The entries as they are on this device, read once the model has named them. */
	const lookup = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return findEntriesToDelete(context.session.userId, part.input.ids);
	});
</script>

{#snippet finding()}
	<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
		<Spinner />
		{m['chat.findingEntries']()}
	</p>
{/snippet}

<!-- Each state of the tool call: finding the entries, the proposal to confirm, then the outcome. -->
{#if part.state === 'input-streaming'}
	{@render finding()}
{:else if part.state === 'input-available' && lookup}
	{#await lookup}
		{@render finding()}
	{:then found}
		{#if found.entries.length > 0}
			<DeleteEntriesProposal toolCallId={part.toolCallId} {found} {skipped} />
		{/if}
		<!-- With nothing found, the app answers the model by itself and the output shows instead. -->
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.deleteEntriesFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-available'}
	{#if part.output.deleted.length > 0}
		<DeleteEntriesResult deleted={part.output.deleted} />
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4" />
			{m['chat.deleteEntriesCancelled']()}
		</p>
	{:else}
		<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
			<SearchXIcon class="size-4" />
			{m['chat.noEntriesFound']()}
		</p>
	{/if}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.deleteEntriesFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
