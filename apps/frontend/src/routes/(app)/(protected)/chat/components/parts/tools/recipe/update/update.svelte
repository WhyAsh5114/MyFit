<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { SearchXIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { planRecipeUpdate } from '#lib/features/assistant/tools/recipe/update.js';
	import UpdateRecipeProposal from './proposal.svelte';
	import UpdateRecipeResult from './result.svelte';

	type UpdateRecipePart = Extract<MyUIMessage['parts'][number], { type: 'tool-updateRecipe' }>;
	const { part, active }: { part: UpdateRecipePart; active: boolean } = $props();

	const context = getChatPageContext();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	const plan = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return planRecipeUpdate(context.session.userId, part.input);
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
{:else if part.state === 'input-available' && plan}
	{#await plan}
		{@render finding()}
	{:then planned}
		{#if !planned.notFound}
			<UpdateRecipeProposal toolCallId={part.toolCallId} {planned} {skipped} />
		{/if}
		<!-- When the recipe is missing, the app answers the model by itself and the output shows instead. -->
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.updateRecipeFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-available'}
	{#if part.output.updated && part.output.recipe}
		<UpdateRecipeResult recipe={part.output.recipe} />
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4 shrink-0" />
			{m['chat.updateRecipeCancelled']()}
		</p>
	{:else}
		<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
			<SearchXIcon class="size-4 shrink-0" />
			{m['foodDiary.recipes.notFound']()}
		</p>
	{/if}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.updateRecipeFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
