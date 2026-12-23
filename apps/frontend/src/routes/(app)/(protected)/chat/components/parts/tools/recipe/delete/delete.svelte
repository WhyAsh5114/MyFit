<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { SearchXIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { findRecipesToDelete } from '#lib/features/assistant/tools/recipe/delete.js';
	import DeleteRecipesProposal from './proposal.svelte';
	import DeleteRecipesResult from './result.svelte';

	type DeleteRecipesPart = Extract<MyUIMessage['parts'][number], { type: 'tool-deleteRecipes' }>;
	const { part, active }: { part: DeleteRecipesPart; active: boolean } = $props();

	const context = getChatPageContext();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	const lookup = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return findRecipesToDelete(context.session.userId, part.input.ids);
	});
</script>

{#snippet finding()}
	<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
		<Spinner />
		{m['chat.findingRecipes']()}
	</p>
{/snippet}

{#if part.state === 'input-streaming'}
	{@render finding()}
{:else if part.state === 'input-available' && lookup}
	{#await lookup}
		{@render finding()}
	{:then found}
		{#if found.recipes.length > 0}
			<DeleteRecipesProposal toolCallId={part.toolCallId} {found} {skipped} />
		{/if}
		<!-- With nothing found, the app answers the model by itself and the output shows instead. -->
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.deleteRecipesFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-available'}
	{#if part.output.deleted.length > 0}
		<DeleteRecipesResult deleted={part.output.deleted} />
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4 shrink-0" />
			{m['chat.deleteRecipesCancelled']()}
		</p>
	{:else}
		<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
			<SearchXIcon class="size-4 shrink-0" />
			{m['chat.noRecipesFound']()}
		</p>
	{/if}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.deleteRecipesFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
