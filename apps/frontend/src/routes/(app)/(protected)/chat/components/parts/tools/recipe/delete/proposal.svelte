<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { useDeleteRecipes } from '#lib/features/food-diary/recipe/mutations/delete-many.js';
	import {
		summarizeDeletedRecipe,
		type findRecipesToDelete
	} from '#lib/features/assistant/tools/recipe/delete.js';
	import { formatNumber } from '#lib/format.js';
	import { XIcon } from '@lucide/svelte';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';

	type Props = {
		toolCallId: string;
		found: Awaited<ReturnType<typeof findRecipesToDelete>>;
		skipped: boolean;
	};
	let { toolCallId, found, skipped }: Props = $props();

	const context = getChatPageContext();
	const deleteRecipes = useDeleteRecipes();

	async function confirm() {
		let deleted;
		try {
			deleted = await deleteRecipes.mutateAsync({
				userId: context.session.userId,
				ids: found.recipes.map((recipe) => recipe.id)
			});
		} catch {
			return;
		}
		const ids = new Set(deleted.map((recipe) => recipe.id));
		await context.session.answer({
			tool: 'deleteRecipes',
			toolCallId,
			output: {
				deleted: found.recipes.filter((recipe) => ids.has(recipe.id)).map(summarizeDeletedRecipe),
				cancelled: false,
				notFound: [
					...found.notFound,
					...found.recipes.filter((recipe) => !ids.has(recipe.id)).map((recipe) => recipe.id)
				]
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'deleteRecipes',
			toolCallId,
			output: { deleted: [], cancelled: true, notFound: [] }
		});
	}
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{m['chat.deleteRecipesTitle']()}</Card.Title>
		<Card.Description>{m['chat.deleteRecipesHint']()}</Card.Description>
		{#if skipped}
			<Card.Action>
				<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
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
	</Card.Content>
	{#if !skipped}
		<Card.Footer class="grid grid-cols-2 gap-2">
			<Button
				variant="outline"
				class="min-h-11"
				disabled={deleteRecipes.isPending}
				onclick={cancel}
			>
				{m['common.cancel']()}
			</Button>
			<Button
				variant="destructive"
				class="min-h-11"
				disabled={deleteRecipes.isPending}
				onclick={confirm}
			>
				{#if deleteRecipes.isPending}
					<Spinner />
				{:else}
					{m['chat.deleteRecipes']({ count: found.recipes.length })}
				{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
