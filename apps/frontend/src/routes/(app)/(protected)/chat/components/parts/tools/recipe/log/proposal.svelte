<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { combinedPer100g, forQuantity, totalMacros } from '#lib/domain/nutrition/portion.js';
	import { useCreateFoodEntries } from '#lib/features/food-diary/food-entry/mutations/create-many.js';
	import { recipeToFoodEntries } from '#lib/features/food-diary/recipe/model/mapper.js';
	import type { findRecipeToLog } from '#lib/features/assistant/tools/recipe/log.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import { resolve } from '$app/paths';
	import GroupIcon from '@lucide/svelte/icons/group';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import XIcon from '@lucide/svelte/icons/x';
	import type { MyUITools } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';

	type Recipe = NonNullable<Awaited<ReturnType<typeof findRecipeToLog>>>;
	type Props = {
		toolCallId: string;
		recipe: Recipe;
		input: MyUITools['logRecipe']['input'];
		skipped: boolean;
	};
	let { toolCallId, recipe, input, skipped }: Props = $props();

	/** How far − and + step portions, matching the Log recipe page. */
	const PORTION_STEP = 0.5;

	const context = getChatPageContext();
	const meals = $derived(context.meals);
	const createFoodEntries = useCreateFoodEntries();

	let portions = $derived(input.portions ?? 1);

	const proposedMealId = $derived.by(() => {
		const name = input.meal?.trim().toLowerCase();
		if (!name) return null;
		return meals.find((meal) => meal.name.toLowerCase() === name)?.id ?? null;
	});
	let pickedMealId = $state<string | null | undefined>(undefined);
	const mealId = $derived.by(() => {
		if (pickedMealId === undefined) return proposedMealId;
		return pickedMealId;
	});
	const mealName = $derived(meals.find((meal) => meal.id === mealId)?.name ?? null);
	const eatenAt = $derived(parseLocalDateTime(input.eatenAt));
	const mix = $derived(combinedPer100g(recipe.ingredients));
	const scaledQuantityG = $derived(mix.quantityG * portions);

	function nudge(by: number) {
		const next = Math.round((portions + by) / PORTION_STEP) * PORTION_STEP;
		portions = Math.max(PORTION_STEP, next);
	}

	async function log() {
		const entries = recipeToFoodEntries(recipe.ingredients, {
			eatenAt: eatenAt ?? new Date(),
			mealId,
			portions
		});
		try {
			await createFoodEntries.mutateAsync({
				entries,
				userId: context.session.userId,
				recipeId: recipe.id
			});
		} catch {
			return;
		}
		const totals = totalMacros(entries);
		const round = (value: number) => Math.round(value * 10) / 10;
		await context.session.answer({
			tool: 'logRecipe',
			toolCallId,
			output: {
				logged: true,
				cancelled: false,
				notFound: false,
				recipeName: recipe.name,
				portions,
				meal: mealName,
				totals: {
					kcal: round(totals.kcal),
					carbsG: round(totals.carbsG),
					fatG: round(totals.fatG),
					proteinG: round(totals.proteinG)
				},
				foods: entries.map((entry) => ({
					name: entry.productName,
					quantityG: round(entry.quantityG),
					kcal: Math.round(forQuantity(entry.energyKcal_100g, entry.quantityG))
				}))
			}
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'logRecipe',
			toolCallId,
			output: {
				logged: false,
				cancelled: true,
				notFound: false,
				recipeName: recipe.name,
				portions: null,
				meal: null,
				totals: null,
				foods: []
			}
		});
	}
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{recipe.name}</Card.Title>
		<Card.Description>
			<span class="tabular-nums">
				{m['chat.recipePortions']({ portions: formatAmount(portions) })}
			</span>
			{#if eatenAt}
				· <span class="tabular-nums">{whenLabel(eatenAt)}</span>
			{/if}
		</Card.Description>
		{#if skipped}
			<Card.Action>
				<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content>
		<FoodCard
			food={{ ...mix, productName: recipe.name, brands: null }}
			quantityG={scaledQuantityG}
		/>
	</Card.Content>
	<Card.Content class="flex flex-col gap-2">
		<Table.Root class="text-xs">
			<Table.Body>
				{#each recipe.ingredients as ingredient (ingredient.id)}
					{@const quantityG = ingredient.quantityG * portions}
					{@const kcal = forQuantity(ingredient.energyKcal_100g, quantityG)}
					<Table.Row>
						<Table.Cell class="max-w-48 truncate py-1.5 font-medium">
							{ingredient.productName}
						</Table.Cell>
						<Table.Cell
							class="py-1.5 text-end whitespace-nowrap text-muted-foreground tabular-nums"
						>
							{`${formatNumber(kcal)} kcal · ${formatAmount(quantityG)} g`}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>

		{#if !skipped}
			<InputGroup.Root class="overflow-hidden">
				<InputGroup.Addon class="p-0">
					<InputGroup.Button
						size="icon-sm"
						class="size-11 rounded-none"
						aria-label={m['foodDiary.recipes.fewerPortions']()}
						disabled={portions <= PORTION_STEP || createFoodEntries.isPending}
						onclick={() => nudge(-PORTION_STEP)}
					>
						<MinusIcon />
					</InputGroup.Button>
				</InputGroup.Addon>
				<div class="flex flex-1 items-baseline justify-center gap-1.5 text-sm">
					<span class="font-medium tabular-nums">{formatAmount(portions)}</span>
					<span class="text-xs text-muted-foreground">{m['foodDiary.recipes.portions']()}</span>
				</div>
				<InputGroup.Addon align="inline-end" class="p-0">
					<InputGroup.Button
						size="icon-sm"
						class="size-11 rounded-none"
						aria-label={m['foodDiary.recipes.morePortions']()}
						disabled={createFoodEntries.isPending}
						onclick={() => nudge(PORTION_STEP)}
					>
						<PlusIcon />
					</InputGroup.Button>
				</InputGroup.Addon>
			</InputGroup.Root>

			{#if meals.length > 0}
				<Select.Root
					type="single"
					value={mealId ?? undefined}
					onValueChange={(value) => (pickedMealId = value === '' ? null : value)}
					allowDeselect
				>
					<Select.Trigger class="min-h-11 w-full" aria-label={m['foodDiary.entryMeal']()}>
						<GroupIcon class="size-4 text-muted-foreground" />
						<span class="flex-1 text-start">{mealName ?? m['chat.noMeal']()}</span>
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each meals as meal (meal.id)}
								<Select.Item value={meal.id} label={meal.name}>{meal.name}</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			{:else}
				<div class="flex items-center gap-2 text-muted-foreground">
					<GroupIcon class="size-4 shrink-0" />
					<span class="flex-1">{m['chat.noMealsYet']()}</span>
					<Button
						variant="link"
						class="h-11 px-0"
						href={resolve('/(app)/(protected)/food-diary/meals')}
					>
						{m['chat.setUpMeals']()}
					</Button>
				</div>
			{/if}
		{/if}
	</Card.Content>
	{#if !skipped}
		<Card.Footer class="grid grid-cols-2 gap-2">
			<Button
				variant="outline"
				class="min-h-11"
				disabled={createFoodEntries.isPending}
				onclick={cancel}
			>
				{m['common.cancel']()}
			</Button>
			<Button class="min-h-11" disabled={createFoodEntries.isPending} onclick={log}>
				{#if createFoodEntries.isPending}<Spinner />{:else}{m['common.log']()}{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
