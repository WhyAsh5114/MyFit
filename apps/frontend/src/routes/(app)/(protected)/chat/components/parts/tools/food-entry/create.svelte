<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { useCreateFoodEntry } from '#lib/features/food-diary/food-entry/mutations/create.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import { findMealByName } from '#lib/features/assistant/tools/_common/find-meal.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { foodInputToFormData } from '#lib/features/assistant/tools/food-entry/create.js';
	import { formatAmount } from '#lib/format.js';
	import type { MyUITools } from '@myfit/api';
	import CreateStates from '../_common/create-states.svelte';
	import MealPicker from '../_common/meal-picker.svelte';
	import ProposalCard from '../_common/proposal-card.svelte';
	import type { ToolPart } from '../tool-part.js';

	type Food = MyUITools['createFoodEntry']['input'];

	const { part, active }: { part: ToolPart<'createFoodEntry'>; active: boolean } = $props();

	const context = getChatPageContext();
	const createFoodEntry = useCreateFoodEntry();

	// Its own step, so a reload of the same meals doesn't undo the user's pick.
	const proposedMealId = $derived(findMealByName(context.meals, part.input?.meal)?.id ?? null);
	let mealId = $derived(proposedMealId);

	/** When the model says it was eaten, or `null` for "now", which is fixed when the user logs it. */
	const eatenAt = $derived(parseLocalDateTime(part.input?.eatenAt));

	const loggedMeal = $derived(part.state === 'output-available' ? part.output.meal : null);
	const describe = ({ brands, quantityG }: Food) =>
		[brands, `${formatAmount(quantityG)} g`, eatenAt && whenLabel(eatenAt), loggedMeal]
			.filter(Boolean)
			.join(' · ');

	function log(food: Food) {
		const data = foodInputToFormData(food, { mealId, eatenAt: eatenAt ?? new Date() });
		const meal = context.meals.find(({ id }) => id === mealId)?.name ?? null;
		return context.session.confirm({
			tool: 'createFoodEntry',
			toolCallId: part.toolCallId,
			write: () => createFoodEntry.mutateAsync({ data, userId: context.session.userId }),
			output: () => ({ logged: true, meal })
		});
	}

	const cancel = () =>
		context.session.answer({
			tool: 'createFoodEntry',
			toolCallId: part.toolCallId,
			output: { logged: false, meal: null }
		});
</script>

<CreateStates
	{part}
	{active}
	isDone={(output) => output.logged}
	text={{ preparing: m['chat.estimating'](), failed: m['chat.createFailed']() }}
>
	{#snippet card(food, status)}
		<ProposalCard
			title={food.name}
			description={describe(food)}
			confirmLabel={m['common.log']()}
			doneLabel={m['chat.logged']()}
			pending={createFoodEntry.isPending}
			{status}
			onconfirm={() => log(food)}
			oncancel={cancel}
		>
			<FoodCard
				food={{ ...food, productName: food.name, brands: null }}
				quantityG={food.quantityG}
			/>
			{#if status === 'asking'}<MealPicker bind:mealId />{/if}
		</ProposalCard>
	{/snippet}
</CreateStates>
