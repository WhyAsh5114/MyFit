<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { isNothingFound, planRecipeUpdate } from '#lib/features/assistant/tools/recipe/update.js';
	import ToolStates from '../../_common/tool-states.svelte';
	import type { ToolPart } from '../../tool-part.js';
	import UpdateRecipeProposal from './proposal.svelte';
	import UpdateRecipeResult from './result.svelte';

	const { part, active }: { part: ToolPart<'updateRecipe'>; active: boolean } = $props();

	const context = getChatPageContext();

	const notFound = $derived.by(() => {
		// The recipe is there, but not the ingredients the edit names.
		if (part.output?.notFoundIngredients?.length) return m['chat.recipeFoodsNotFound']();
		return m['foodDiary.recipes.notFound']();
	});
</script>

<ToolStates
	{part}
	{active}
	find={(input) => planRecipeUpdate(context.session.userId, input)}
	isDone={(output) => output.updated && output.recipe !== null}
	text={{
		finding: m['chat.findingRecipe'](),
		cancelled: m['chat.updateRecipeCancelled'](),
		notFound,
		failed: m['chat.updateRecipeFailed']()
	}}
>
	{#snippet proposal(planned, skipped)}
		{#if !isNothingFound(planned)}
			<UpdateRecipeProposal toolCallId={part.toolCallId} {planned} {skipped} />
		{/if}
	{/snippet}

	{#snippet result(output)}
		{#if output.recipe}
			<UpdateRecipeResult recipe={output.recipe} />
		{/if}
	{/snippet}
</ToolStates>
