<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { useDeleteRecipes } from '#lib/features/food-diary/recipe/mutations/delete-many.js';
	import {
		findRecipesToDelete,
		summarizeDeletedRecipe
	} from '#lib/features/assistant/tools/recipe/delete.js';
	import { settle } from '#lib/features/assistant/tools/_common/settle.js';
	import { formatNumber } from '#lib/format.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ProposalCard from '../_common/proposal-card.svelte';
	import ResultCard from '../_common/result-card.svelte';
	import ToolStates from '../_common/tool-states.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'deleteRecipes'>; active: boolean } = $props();

	const context = getChatPageContext();
	const deleteRecipes = useDeleteRecipes();

	async function confirm(found: Awaited<ReturnType<typeof findRecipesToDelete>>) {
		let deleted;
		try {
			deleted = await deleteRecipes.mutateAsync({
				userId: context.session.userId,
				ids: found.recipes.map(({ id }) => id)
			});
		} catch {
			return; // The mutation showed a toast, and the card stays open for another try.
		}
		const { done, notFound } = settle(found.recipes, deleted, found.notFound);
		await context.session.answer({
			tool: 'deleteRecipes',
			toolCallId: part.toolCallId,
			output: { deleted: done.map(summarizeDeletedRecipe), cancelled: false, notFound }
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'deleteRecipes',
			toolCallId: part.toolCallId,
			output: { deleted: [], cancelled: true, notFound: [] }
		});
	}
</script>

<ToolStates
	{part}
	{active}
	find={({ ids }) => findRecipesToDelete(context.session.userId, ids)}
	isDone={(output) => output.deleted.length > 0}
	text={{
		finding: m['chat.findingRecipes'](),
		cancelled: m['chat.deleteRecipesCancelled'](),
		notFound: m['chat.noRecipesFound'](),
		failed: m['chat.deleteRecipesFailed']()
	}}
>
	{#snippet proposal(found, skipped)}
		{#if found.recipes.length > 0}
			<ProposalCard
				title={m['chat.deleteRecipesTitle']()}
				description={m['chat.deleteRecipesHint']()}
				confirmLabel={m['chat.deleteRecipes']({ count: found.recipes.length })}
				destructive
				pending={deleteRecipes.isPending}
				{skipped}
				onconfirm={() => confirm(found)}
				oncancel={cancel}
			>
				<Table.Root class="text-xs">
					<Table.Body>
						{#each found.recipes as recipe (recipe.id)}
							<Table.Row>
								<Table.Cell class="max-w-48 truncate py-1.5 font-medium">
									{recipe.name}
									{#if recipe.foods.length > 0}
										<span class="block truncate font-normal text-muted-foreground">
											{recipe.foods.join(', ')}
										</span>
									{/if}
								</Table.Cell>
								<Table.Cell
									class="py-1.5 text-end whitespace-nowrap text-muted-foreground tabular-nums"
								>
									{`${formatNumber(recipe.kcal)} kcal`}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</ProposalCard>
		{/if}
	{/snippet}

	{#snippet result(output)}
		<ResultCard title={m['chat.deleteRecipesTitle']()} badge={m['chat.recipesDeleted']()}>
			{#each output.deleted as recipe, index (index)}
				<Table.Row class="text-muted-foreground line-through">
					<Table.Cell class="max-w-48 truncate py-1.5">{recipe.name}</Table.Cell>
					<Table.Cell class="py-1.5 text-end whitespace-nowrap tabular-nums">
						{`${formatNumber(recipe.kcal)} kcal`}
					</Table.Cell>
				</Table.Row>
			{/each}
		</ResultCard>
	{/snippet}
</ToolStates>
