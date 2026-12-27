<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import MacrosPieChart from '#lib/components/food/macros-pie-chart.svelte';
	import { combinedPer100g, forQuantity, macrosFor } from '#lib/domain/nutrition/portion.js';
	import { prepareRecipeToCreate } from '#lib/features/assistant/tools/recipe/create.js';
	import type { RecipeFormSchema } from '#lib/features/food-diary/recipe/model/schema.js';
	import { useSaveRecipe } from '#lib/features/food-diary/recipe/mutations/save.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import CreateStates from '../_common/create-states.svelte';
	import ProposalCard from '../_common/proposal-card.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'createRecipe'>; active: boolean } = $props();

	const context = getChatPageContext();
	const saveRecipe = useSaveRecipe();

	const save = (recipe: RecipeFormSchema) =>
		context.session.confirm({
			tool: 'createRecipe',
			toolCallId: part.toolCallId,
			write: () => saveRecipe.mutateAsync({ recipe, userId: context.session.userId }),
			output: () => ({ saved: true, id: recipe.id, name: recipe.name })
		});

	const cancel = (name: string, duplicateName: boolean) =>
		context.session.answer({
			tool: 'createRecipe',
			toolCallId: part.toolCallId,
			output: { saved: false, id: null, name, ...(duplicateName && { duplicateName }) }
		});
</script>

<CreateStates
	{part}
	{active}
	isDone={(output) => output.saved}
	text={{ preparing: m['chat.buildingRecipe'](), failed: m['chat.createRecipeFailed']() }}
>
	{#snippet card(input, status)}
		{#await prepareRecipeToCreate(context.session.userId, input) then { recipe, duplicateName }}
			{@const mix = combinedPer100g(recipe.ingredients)}
			{@const totalKcal = forQuantity(mix.energyKcal_100g, mix.quantityG)}
			{@const showShare = recipe.ingredients.length >= 2 && totalKcal > 0}
			<!-- Once saved, the name is taken by this recipe itself. -->
			{@const nameTaken = part.state === 'input-available' && duplicateName}
			<ProposalCard
				title={recipe.name}
				description={`${m['chat.newRecipe']()} · ${formatAmount(mix.quantityG)} g`}
				confirmLabel={m['foodDiary.recipes.save']()}
				doneLabel={m['chat.saved']()}
				blocked={nameTaken}
				pending={saveRecipe.isPending}
				{status}
				onconfirm={() => save(recipe)}
				oncancel={() => cancel(recipe.name, nameTaken)}
			>
				<FoodCard
					food={{ ...mix, productName: recipe.name, brands: null }}
					quantityG={mix.quantityG}
				/>
				<Item.Group class="border-t pt-2">
					{#each recipe.ingredients as ingredient (ingredient.id)}
						{@const macros = macrosFor(ingredient, ingredient.quantityG)}
						{@const share = showShare ? macros.kcal / totalKcal : undefined}
						<Item.Root
							size="xs"
							class="flex-nowrap rounded-none border-0 px-0 not-last:border-b last:pb-0"
						>
							<Item.Media aria-hidden="true">
								<MacrosPieChart
									compact
									{share}
									carbs={macros.carbsG}
									fat={macros.fatG}
									protein={macros.proteinG}
									kcal={macros.kcal}
								/>
							</Item.Media>
							<Item.Content class="min-w-0">
								<Item.Title class="block! w-full! min-w-0 truncate text-xs">
									{ingredient.productName}
								</Item.Title>
								<Item.Description class="truncate text-xs tabular-nums">
									{`${formatNumber(macros.kcal)} kcal · ${formatAmount(ingredient.quantityG)} g`}
								</Item.Description>
								{#if share !== undefined}
									<span class="sr-only">
										{m['foodDiary.recipes.shareOfCalories']({ percent: Math.round(share * 100) })}
									</span>
								{/if}
							</Item.Content>
							{#if share !== undefined}
								<Item.Actions aria-hidden="true" class="text-xs text-muted-foreground tabular-nums">
									{`${Math.round(share * 100)}%`}
								</Item.Actions>
							{/if}
						</Item.Root>
					{/each}
				</Item.Group>
				{#if nameTaken}
					<Item.Root
						variant="outline"
						size="xs"
						role="status"
						class="flex-nowrap items-start border-warning-ink/25 bg-warning/10 text-warning-ink"
					>
						<Item.Media variant="icon" class="mt-0.5 text-warning-ink">
							<TriangleAlertIcon />
						</Item.Media>
						<Item.Content>
							<Item.Description class="line-clamp-none text-xs text-warning-ink">
								{m['chat.recipeNameDuplicate']({ name: recipe.name })}
							</Item.Description>
						</Item.Content>
					</Item.Root>
				{/if}
			</ProposalCard>
		{:catch}
			<Bubble.Root variant="destructive">
				<Bubble.Content>{m['chat.createRecipeFailed']()}</Bubble.Content>
			</Bubble.Root>
		{/await}
	{/snippet}
</CreateStates>
