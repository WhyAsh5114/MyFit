<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { combinedPer100g, forQuantity } from '#lib/domain/nutrition/portion.js';
	import { useCreateFoodEntries } from '#lib/features/food-diary/food-entry/mutations/create-many.js';
	import { recipeToFoodEntries } from '#lib/features/food-diary/recipe/model/mapper.js';
	import { PORTION_STEP, stepPortions } from '#lib/features/food-diary/recipe/portions.js';
	import {
		cancelledRecipeLog,
		summarizeRecipeLog,
		type findRecipeToLog
	} from '#lib/features/assistant/tools/recipe/log.js';
	import { findMealByName } from '#lib/features/assistant/tools/_common/find-meal.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { formatAmount } from '#lib/format.js';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { MyUITools } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import MealPicker from '../../_common/meal-picker.svelte';
	import ProposalCard from '../../_common/proposal-card.svelte';
	import type { ProposalStatus } from '../../tool-part.js';
	import FoodsTable from './foods-table.svelte';

	type Props = {
		toolCallId: string;
		recipe: NonNullable<Awaited<ReturnType<typeof findRecipeToLog>>>;
		input: MyUITools['logRecipe']['input'];
		status: ProposalStatus;
	};
	const { toolCallId, recipe, input, status }: Props = $props();

	const context = getChatPageContext();
	const createFoodEntries = useCreateFoodEntries();

	let portions = $derived(input.portions ?? 1);

	// Its own step, so a reload of the same meals doesn't undo the user's pick.
	const proposedMealId = $derived(findMealByName(context.meals, input.meal)?.id ?? null);
	let mealId = $derived(proposedMealId);

	const eatenAt = $derived(parseLocalDateTime(input.eatenAt));
	const mix = $derived(combinedPer100g(recipe.ingredients));
	const foods = $derived(
		recipe.ingredients.map(({ productName, energyKcal_100g, quantityG }) => ({
			name: productName,
			quantityG: quantityG * portions,
			kcal: forQuantity(energyKcal_100g, quantityG * portions)
		}))
	);

	function log() {
		const entries = recipeToFoodEntries(recipe.ingredients, {
			eatenAt: eatenAt ?? new Date(),
			mealId,
			portions
		});
		const meal = context.meals.find(({ id }) => id === mealId)?.name ?? null;
		const output = summarizeRecipeLog(entries, { recipeName: recipe.name, portions, meal });
		return context.session.confirm({
			tool: 'logRecipe',
			toolCallId,
			write: () =>
				createFoodEntries.mutateAsync({
					entries,
					userId: context.session.userId,
					recipeId: recipe.id
				}),
			output: () => output
		});
	}

	const cancel = () =>
		context.session.answer({
			tool: 'logRecipe',
			toolCallId,
			output: cancelledRecipeLog(recipe.name)
		});
</script>

<ProposalCard
	title={recipe.name}
	description={[
		m['chat.recipePortions']({ portions: formatAmount(portions) }),
		eatenAt && whenLabel(eatenAt)
	]
		.filter(Boolean)
		.join(' · ')}
	confirmLabel={m['common.log']()}
	pending={createFoodEntries.isPending}
	{status}
	onconfirm={log}
	oncancel={cancel}
>
	<FoodCard
		food={{ ...mix, productName: recipe.name, brands: null }}
		quantityG={mix.quantityG * portions}
	/>
	<FoodsTable {foods} />
	{#if status === 'asking'}
		<InputGroup.Root class="overflow-hidden">
			<InputGroup.Addon class="p-0">
				<InputGroup.Button
					size="icon-sm"
					class="size-11 rounded-none"
					aria-label={m['foodDiary.recipes.fewerPortions']()}
					disabled={portions <= PORTION_STEP || createFoodEntries.isPending}
					onclick={() => (portions = stepPortions(portions, -1))}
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
					onclick={() => (portions = stepPortions(portions, 1))}
				>
					<PlusIcon />
				</InputGroup.Button>
			</InputGroup.Addon>
		</InputGroup.Root>
		<MealPicker bind:mealId />
	{/if}
</ProposalCard>
