<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { useSaveRecipe } from '#lib/features/food-diary/recipe/mutations/save.js';
	import {
		summarizeRecipeUpdate,
		type PlannedRecipeUpdate
	} from '#lib/features/assistant/tools/recipe/update.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ProposalCard from '../../_common/proposal-card.svelte';
	import type { ProposalStatus } from '../../tool-part.js';

	type Props = {
		toolCallId: string;
		planned: PlannedRecipeUpdate;
		status: ProposalStatus;
	};
	let { toolCallId, planned, status }: Props = $props();

	const context = getChatPageContext();
	const saveRecipe = useSaveRecipe();

	const blocked = $derived(
		planned.duplicateName || planned.emptyIngredients || !planned.nextRecipe
	);

	async function confirm() {
		if (!planned.nextRecipe || blocked) return;
		if (planned.hasChanges) {
			try {
				await saveRecipe.mutateAsync({
					recipe: planned.nextRecipe,
					userId: context.session.userId
				});
			} catch {
				return;
			}
		}
		await context.session.answer({
			tool: 'updateRecipe',
			toolCallId,
			output: {
				updated: true,
				cancelled: false,
				notFound: false,
				notFoundIngredients: planned.notFoundIngredients,
				recipe: summarizeRecipeUpdate(planned)
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'updateRecipe',
			toolCallId,
			output: {
				updated: false,
				cancelled: true,
				notFound: false,
				...(planned.duplicateName && { duplicateName: true }),
				recipe: null
			}
		});
	}
</script>

{#snippet macroDelta(letter: string, color: string, before: number, after: number)}
	{@const beforeText = formatAmount(before)}
	{@const afterText = formatAmount(after)}
	<span>
		<strong class={color}>{letter}</strong>
		{#if beforeText !== afterText}
			<span class="line-through">{beforeText}</span> → {`${afterText} g`}
		{:else}
			{`${afterText} g`}
		{/if}
	</span>
{/snippet}

{#snippet warning(message: string)}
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
				{message}
			</Item.Description>
		</Item.Content>
	</Item.Root>
{/snippet}

<ProposalCard
	title={m['chat.updateRecipeTitle']()}
	description={planned.beforeName}
	confirmLabel={m['chat.saveChanges']()}
	{blocked}
	pending={saveRecipe.isPending}
	{status}
	onconfirm={confirm}
	oncancel={cancel}
>
	<Item.Root variant="muted" size="xs" class="border-border">
		<Item.Content class="gap-1.5">
			<Item.Header class="text-xs">
				<span class="text-muted-foreground">{m['chat.recipeTotal']()}</span>
				<span class="inline-flex items-center gap-1.5 tabular-nums">
					<span class="text-muted-foreground line-through">
						{formatNumber(planned.beforeTotals.kcal)}
					</span>
					<ArrowRightIcon class="size-3 text-muted-foreground" />
					<strong class="text-foreground">
						{`${formatNumber(planned.afterTotals.kcal)} kcal`}
					</strong>
				</span>
			</Item.Header>
			<Item.Description class="line-clamp-none flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
				{@render macroDelta(
					'C',
					'text-chart-carbs',
					planned.beforeTotals.carbsG,
					planned.afterTotals.carbsG
				)}
				{@render macroDelta(
					'F',
					'text-chart-fat',
					planned.beforeTotals.fatG,
					planned.afterTotals.fatG
				)}
				{@render macroDelta(
					'P',
					'text-chart-protein',
					planned.beforeTotals.proteinG,
					planned.afterTotals.proteinG
				)}
			</Item.Description>
		</Item.Content>
	</Item.Root>

	{#if planned.hasChanges}
		<Item.Group>
			{#if planned.nameChanged}
				<Item.Root
					size="xs"
					class="flex-nowrap items-start rounded-none border-0 px-0 not-last:border-b"
				>
					<Item.Media aria-hidden="true">
						<Badge
							variant="outline"
							class="size-5 justify-center rounded border-transparent bg-primary/15 px-0 font-mono text-xs font-bold text-primary"
						>
							~
						</Badge>
					</Item.Media>
					<Item.Content class="min-w-0">
						<Item.Title class="text-xs">{m['chat.fieldName']()}</Item.Title>
						<Item.Description class="line-clamp-none text-xs">
							<span class="line-through">{planned.beforeName}</span> → {planned.afterName}
						</Item.Description>
					</Item.Content>
				</Item.Root>
			{/if}

			{#each planned.added as food (food.id)}
				<Item.Root
					size="xs"
					class="flex-nowrap items-start rounded-none border-0 px-0 not-last:border-b"
				>
					<Item.Media aria-hidden="true">
						<Badge
							variant="outline"
							class="size-5 justify-center rounded border-transparent bg-success/15 px-0 font-mono text-xs font-bold text-success-ink"
						>
							+
						</Badge>
					</Item.Media>
					<Item.Content class="min-w-0">
						<Item.Title class="block! w-full! min-w-0 truncate text-xs">{food.name}</Item.Title>
						<Item.Description class="text-xs tabular-nums">
							{`${formatNumber(food.kcal)} kcal · ${formatAmount(food.quantityG)} g`}
						</Item.Description>
					</Item.Content>
					<Item.Actions>
						<span class="label-mono text-success-ink">{m['chat.recipeFoodAdded']()}</span>
					</Item.Actions>
				</Item.Root>
			{/each}

			{#each planned.changed as food (food.id)}
				<Item.Root
					size="xs"
					class="flex-nowrap items-start rounded-none border-0 px-0 not-last:border-b"
				>
					<Item.Media aria-hidden="true">
						<Badge
							variant="outline"
							class="size-5 justify-center rounded border-transparent bg-primary/15 px-0 font-mono text-xs font-bold text-primary"
						>
							~
						</Badge>
					</Item.Media>
					<Item.Content class="min-w-0">
						<Item.Title class="block! w-full! min-w-0 truncate text-xs">
							{#if food.beforeName !== food.afterName}
								<span class="text-muted-foreground line-through">{food.beforeName}</span>
								→ {food.afterName}
							{:else}
								{food.afterName}
							{/if}
						</Item.Title>
						<Item.Description class="text-xs tabular-nums">
							{#if food.beforeKcal !== food.afterKcal}
								<span class="line-through">{formatNumber(food.beforeKcal)}</span>
								→ {`${formatNumber(food.afterKcal)} kcal`}
							{:else if food.nutritionChanged}
								{m['chat.recipeFoodChanged']()}
							{:else}
								{`${formatNumber(food.afterKcal)} kcal`}
							{/if}
						</Item.Description>
					</Item.Content>
					{#if food.beforeQuantityG !== food.afterQuantityG}
						<Item.Actions class="flex-col items-end gap-0 text-xs tabular-nums">
							<span class="text-muted-foreground line-through">
								{`${formatAmount(food.beforeQuantityG)} g`}
							</span>
							<span class="font-medium">{`${formatAmount(food.afterQuantityG)} g`}</span>
						</Item.Actions>
					{/if}
				</Item.Root>
			{/each}

			{#each planned.removed as food (food.id)}
				<Item.Root
					size="xs"
					class="flex-nowrap items-start rounded-none border-0 px-0 not-last:border-b"
				>
					<Item.Media aria-hidden="true">
						<Badge
							variant="outline"
							class="size-5 justify-center rounded border-transparent bg-destructive/15 px-0 font-mono text-xs font-bold text-destructive"
						>
							−
						</Badge>
					</Item.Media>
					<Item.Content class="min-w-0">
						<Item.Title
							class="block! w-full! min-w-0 truncate text-xs text-muted-foreground line-through"
						>
							{food.name}
						</Item.Title>
						<Item.Description class="text-xs tabular-nums">
							{`${formatNumber(food.kcal)} kcal · ${formatAmount(food.quantityG)} g`}
						</Item.Description>
					</Item.Content>
					<Item.Actions>
						<span class="label-mono text-destructive">{m['chat.recipeFoodRemoved']()}</span>
					</Item.Actions>
				</Item.Root>
			{/each}
		</Item.Group>
	{:else}
		<p class="text-xs text-muted-foreground">{m['chat.noChanges']()}</p>
	{/if}

	{#if planned.unchanged.length > 0}
		<p class="truncate text-xs text-muted-foreground">
			{m['chat.recipeUnchangedFoods']({ foods: planned.unchanged.join(', ') })}
		</p>
	{/if}

	{#if planned.duplicateName}
		{@render warning(m['chat.recipeNameDuplicate']({ name: planned.afterName }))}
	{:else if planned.emptyIngredients}
		{@render warning(m['chat.recipeNeedsFood']())}
	{/if}
</ProposalCard>
