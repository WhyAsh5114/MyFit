<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import MacrosPieChart from '#lib/components/food/macros-pie-chart.svelte';
	import { combinedPer100g, forQuantity, macrosFor } from '#lib/domain/nutrition/portion.js';
	import { prepareRecipeToCreate } from '#lib/features/assistant/tools/recipe/create.js';
	import { useSaveRecipe } from '#lib/features/food-diary/recipe/mutations/save.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import XIcon from '@lucide/svelte/icons/x';
	import { getChatPageContext } from '../../../chat.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'createRecipe'>; active: boolean } = $props();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);

	const context = getChatPageContext();
	const saveRecipe = useSaveRecipe();

	const prepared = $derived.by(() => {
		if (part.state !== 'input-available' && part.state !== 'output-available') return null;
		return prepareRecipeToCreate(context.session.userId, part.input);
	});

	async function save(data: Awaited<ReturnType<typeof prepareRecipeToCreate>>) {
		if (data.duplicateName) return;
		try {
			await saveRecipe.mutateAsync({ recipe: data.recipe, userId: context.session.userId });
		} catch {
			// The mutation already showed a toast, and the card stays open so the user can retry.
			return;
		}
		await context.session.answer({
			tool: 'createRecipe',
			toolCallId: part.toolCallId,
			output: { saved: true, id: data.recipe.id, name: data.recipe.name }
		});
	}

	function cancel(name: string, duplicateName: boolean) {
		void context.session.answer({
			tool: 'createRecipe',
			toolCallId: part.toolCallId,
			output: { saved: false, id: null, name, ...(duplicateName && { duplicateName: true }) }
		});
	}
</script>

{#snippet building()}
	<Bubble.Root variant="ghost">
		<Bubble.Content class="flex items-center gap-2 text-muted-foreground">
			<Spinner />
			{m['chat.buildingRecipe']()}
		</Bubble.Content>
	</Bubble.Root>
{/snippet}

{#if part.state === 'input-streaming'}
	{@render building()}
{:else if (part.state === 'input-available' || part.state === 'output-available') && prepared}
	{#await prepared}
		{@render building()}
	{:then data}
		{@const recipe = data.recipe}
		{@const mix = combinedPer100g(recipe.ingredients)}
		{@const totalKcal = forQuantity(mix.energyKcal_100g, mix.quantityG)}
		{@const showShare = recipe.ingredients.length >= 2 && totalKcal > 0}
		{@const duplicateWarning = part.state === 'input-available' && data.duplicateName}
		<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
			<Card.Header>
				<Card.Title>{recipe.name}</Card.Title>
				<Card.Description>
					{m['chat.newRecipe']()} ·
					<span class="tabular-nums">{formatAmount(mix.quantityG)} g</span>
				</Card.Description>
				{#if part.state === 'output-available' || skipped}
					<Card.Action>
						{#if part.state === 'output-available' && part.output.saved}
							<Badge variant="secondary"><CheckIcon /> {m['chat.saved']()}</Badge>
						{:else if skipped}
							<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
						{:else}
							<Badge variant="outline"><XIcon /> {m['chat.cancelled']()}</Badge>
						{/if}
					</Card.Action>
				{/if}
			</Card.Header>
			<Card.Content>
				<FoodCard
					food={{ ...mix, productName: recipe.name, brands: null }}
					quantityG={mix.quantityG}
				/>
			</Card.Content>
			<Card.Content class="flex flex-col gap-2.5">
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
				{#if duplicateWarning}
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
			</Card.Content>
			{#if part.state === 'input-available' && !skipped}
				<Card.Footer class="grid grid-cols-2 gap-2">
					<Button
						variant="outline"
						class="min-h-11"
						disabled={saveRecipe.isPending}
						onclick={() => cancel(recipe.name, duplicateWarning)}
					>
						{m['common.cancel']()}
					</Button>
					<Button
						class="min-h-11"
						disabled={saveRecipe.isPending || duplicateWarning}
						onclick={() => save(data)}
					>
						{#if saveRecipe.isPending}<Spinner />{:else}{m['foodDiary.recipes.save']()}{/if}
					</Button>
				</Card.Footer>
			{/if}
		</Card.Root>
	{:catch}
		<Bubble.Root variant="destructive">
			<Bubble.Content>{m['chat.createRecipeFailed']()}</Bubble.Content>
		</Bubble.Root>
	{/await}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.createRecipeFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
