<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { SearchXIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { planUpdates } from '#lib/features/assistant/tools/food-entry/update.js';
	import UpdateEntriesProposal from './proposal.svelte';
	import UpdateEntriesResult from './result.svelte';

	type UpdateFoodEntriesPart = Extract<
		MyUIMessage['parts'][number],
		{ type: 'tool-updateFoodEntries' }
	>;
	const { part, active }: { part: UpdateFoodEntriesPart; active: boolean } = $props();

	const context = getChatPageContext();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	/** The edits against the entries on this device, read once the model has named them. */
	const plan = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return planUpdates(context.session.userId, part.input.edits, context.meals);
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
{:else if part.state === 'input-available' && plan}
	{#await plan}
		{@render finding()}
	{:then planned}
		{#if planned.updates.length > 0}
			<UpdateEntriesProposal toolCallId={part.toolCallId} {planned} {skipped} />
		{/if}
		<!-- With nothing found, the app answers the model by itself and the output shows instead. -->
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.deleteEntriesFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-available'}
	{#if part.output.updated.length > 0}
		<UpdateEntriesResult updated={part.output.updated} />
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4" />
			{m['chat.updateEntriesCancelled']()}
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
