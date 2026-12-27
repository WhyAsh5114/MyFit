<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { findRecipeToLog } from '#lib/features/assistant/tools/recipe/log.js';
	import ToolStates from '../../_common/tool-states.svelte';
	import type { ToolPart } from '../../tool-part.js';
	import LogRecipeProposal from './proposal.svelte';
	import LogRecipeResult from './result.svelte';

	const { part, active }: { part: ToolPart<'logRecipe'>; active: boolean } = $props();

	const context = getChatPageContext();
</script>

<ToolStates
	{part}
	{active}
	find={({ recipeId }) => findRecipeToLog(context.session.userId, recipeId)}
	isDone={(output) => output.logged}
	text={{
		finding: m['chat.findingRecipe'](),
		cancelled: m['chat.logRecipeCancelled'](),
		notFound: m['foodDiary.recipes.notFound'](),
		failed: m['chat.logRecipeFailed']()
	}}
>
	{#snippet proposal(recipe, status, input)}
		{#if recipe}
			<LogRecipeProposal
				toolCallId={part.toolCallId}
				{recipe}
				{input}
				skipped={status === 'skipped'}
			/>
		{/if}
	{/snippet}

	{#snippet result(output, input)}
		<LogRecipeResult {input} {output} />
	{/snippet}
</ToolStates>
