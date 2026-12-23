<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { SearchXIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { findRecipeToLog } from '#lib/features/assistant/tools/recipe/log.js';
	import LogRecipeProposal from './proposal.svelte';
	import LogRecipeResult from './result.svelte';

	type LogRecipePart = Extract<MyUIMessage['parts'][number], { type: 'tool-logRecipe' }>;
	const { part, active }: { part: LogRecipePart; active: boolean } = $props();

	const context = getChatPageContext();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	const lookup = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return findRecipeToLog(context.session.userId, part.input.recipeId);
	});
</script>

{#snippet finding()}
	<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
		<Spinner />
		{m['chat.findingRecipe']()}
	</p>
{/snippet}

{#if part.state === 'input-streaming'}
	{@render finding()}
{:else if part.state === 'input-available' && lookup}
	{#await lookup}
		{@render finding()}
	{:then recipe}
		{#if recipe}
			<LogRecipeProposal toolCallId={part.toolCallId} {recipe} input={part.input} {skipped} />
		{/if}
		<!-- When the recipe is missing, the app answers the model by itself and the output shows instead. -->
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.logRecipeFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-available'}
	{#if part.output.logged}
		<LogRecipeResult input={part.input} output={part.output} />
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4 shrink-0" />
			{m['chat.logRecipeCancelled']()}
		</p>
	{:else}
		<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
			<SearchXIcon class="size-4 shrink-0" />
			{m['foodDiary.recipes.notFound']()}
		</p>
	{/if}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.logRecipeFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
