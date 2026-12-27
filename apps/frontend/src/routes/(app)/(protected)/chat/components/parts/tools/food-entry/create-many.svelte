<!--
	@component
	Several foods the model proposed together, on one card with one confirm. The user can leave a food
	out, and tap it to see its macros. Foods for different meals or times are listed under each.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import MacrosPieChart from '#lib/components/food/macros-pie-chart.svelte';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { combinedPer100g, forQuantity, macrosFor } from '#lib/domain/nutrition/portion.js';
	import type { FoodPart } from '#lib/features/assistant/chat/group-parts.js';
	import { whenLabel } from '#lib/features/assistant/tools/_common/local-time.js';
	import { foodInputToFormData } from '#lib/features/assistant/tools/food-entry/create.js';
	import {
		foodSections,
		foodsStatus,
		proposedFoods,
		type FoodSection,
		type ProposedFood
	} from '#lib/features/assistant/tools/food-entry/create-many.js';
	import { useCreateFoodEntries } from '#lib/features/food-diary/food-entry/mutations/create-many.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import { cn } from '#lib/utils.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import MealPicker from '../_common/meal-picker.svelte';
	import ProposalCard from '../_common/proposal-card.svelte';

	const { parts, active }: { parts: FoodPart[]; active: boolean } = $props();

	const context = getChatPageContext();
	const createFoodEntries = useCreateFoodEntries();

	const foods = $derived(proposedFoods(parts));
	const status = $derived(foodsStatus(foods, active));
	const failed = $derived(parts.some((part) => part.state === 'output-error'));
	const arriving = $derived(parts.some((part) => part.state === 'input-streaming'));
	// More foods can still come, so confirming waits for the whole reply.
	const pending = $derived(
		createFoodEntries.isPending || (active && context.session.chat.status === 'streaming')
	);

	/** The foods the user unticked, by call. */
	const leftOut = new SvelteSet<string>();
	/** The meals the user picked, by section. A section without one keeps the proposed meal. */
	const picked = new SvelteMap<string, string | null>();

	// Once some are logged, the card lists those, and names the rest in one line.
	const shown = $derived(status === 'done' ? foods.filter(isLogged) : foods);
	const sections = $derived(foodSections(shown, context.meals));
	const counted = $derived(status === 'asking' ? shown.filter(isTicked) : shown);
	const toLog = $derived(counted.filter(({ answer }) => !answer));
	const notLogged = $derived(status === 'done' ? foods.filter((food) => !isLogged(food)) : []);

	const mix = $derived(combinedPer100g(counted.map(({ input }) => input)));
	const totalKcal = $derived(kcalOf(counted));

	function isLogged({ answer }: ProposedFood) {
		return answer?.logged === true;
	}
	function isTicked(food: ProposedFood) {
		return food.answer ? food.answer.logged : !leftOut.has(food.toolCallId);
	}
	function kcalOf(foods: ProposedFood[]) {
		return foods.reduce(
			(sum, { input }) => sum + forQuantity(input.energyKcal_100g, input.quantityG),
			0
		);
	}

	const mealIdOf = (section: FoodSection) => {
		const choice = picked.get(section.key);
		return choice === undefined ? section.mealId : choice;
	};

	const describe = () => {
		const [section, ...others] = sections;
		const amount = `${formatAmount(mix.quantityG)} g`;
		if (!section || others.length > 0) return amount;
		return [
			amount,
			section.eatenAt && whenLabel(section.eatenAt),
			status !== 'asking' && section.meal
		]
			.filter(Boolean)
			.join(' · ');
	};

	function log() {
		const now = new Date();
		const wanted = new Set(toLog);
		const chosen = sections.flatMap((section) => {
			const mealId = mealIdOf(section);
			return section.foods
				.filter((food) => wanted.has(food))
				.map((food) => ({ food, mealId, eatenAt: section.eatenAt ?? now }));
		});
		// The meal each food goes in, by call. A food that isn't here was left out.
		const meals = new Map(
			chosen.map(({ food, mealId }) => [
				food.toolCallId,
				context.meals.find(({ id }) => id === mealId)?.name ?? null
			])
		);
		const open = foods.filter(({ answer }) => !answer);
		return context.session.confirmAll({
			tool: 'createFoodEntry',
			write: () =>
				createFoodEntries.mutateAsync({
					entries: chosen.map(({ food, mealId, eatenAt }) =>
						foodInputToFormData(food.input, { mealId, eatenAt })
					),
					userId: context.session.userId
				}),
			answers: () =>
				open.map(({ toolCallId }) => ({
					toolCallId,
					output: { logged: meals.has(toolCallId), meal: meals.get(toolCallId) ?? null }
				}))
		});
	}

	const cancel = () =>
		context.session.answerAll(
			'createFoodEntry',
			foods
				.filter(({ answer }) => !answer)
				.map(({ toolCallId }) => ({ toolCallId, output: { logged: false, meal: null } }))
		);
</script>

{#snippet estimating()}
	<div class="flex items-center gap-2 text-muted-foreground">
		<Spinner />
		{m['chat.estimating']()}
	</div>
{/snippet}

{#snippet gram(letter: string, color: string, grams: number)}
	<span><span class={color}>{letter}</span> {formatAmount(grams)}g</span>
{/snippet}

{#snippet foodRow(food: ProposedFood)}
	{@const { input, toolCallId } = food}
	{@const macros = macrosFor(input, input.quantityG)}
	{@const ticked = status !== 'asking' || isTicked(food)}
	<li class="flex items-start border-t">
		{#if status === 'asking'}
			<div class="flex h-13 w-9 shrink-0 items-center">
				<Checkbox
					bind:checked={
						() => ticked,
						(checked) => {
							if (checked) leftOut.delete(toolCallId);
							else leftOut.add(toolCallId);
						}
					}
					disabled={pending || food.answer !== null}
					aria-label={input.name}
				/>
			</div>
		{/if}
		<Collapsible.Root class="min-w-0 flex-1">
			<Collapsible.Trigger
				class="group flex min-h-13 w-full items-center gap-2 rounded-md py-1.5 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<span class={cn('flex min-w-0 flex-1 flex-col', { 'text-muted-foreground': !ticked })}>
					<span
						class={cn(
							'truncate text-sm font-medium group-data-[state=open]:wrap-anywhere group-data-[state=open]:whitespace-normal',
							{ 'line-through': !ticked }
						)}
					>
						{input.name}
					</span>
					<span class="text-xs text-muted-foreground tabular-nums">
						{`${formatNumber(macros.kcal)} kcal · ${formatAmount(input.quantityG)} g`}
					</span>
				</span>
				<!-- The food's part of the card's calories. A picture: the row says its calories. -->
				<span aria-hidden="true" class="shrink-0">
					<MacrosPieChart
						compact
						share={ticked && totalKcal > 0 ? macros.kcal / totalKcal : 0}
						carbs={macros.carbsG}
						fat={macros.fatG}
						protein={macros.proteinG}
						kcal={macros.kcal}
					/>
				</span>
				<ChevronDownIcon
					class="size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
				/>
			</Collapsible.Trigger>
			<Collapsible.Content class="pb-2.5 text-xs text-muted-foreground">
				{#if input.brands}<p class="mb-0.5 wrap-anywhere">{input.brands}</p>{/if}
				<p class="flex gap-3 tabular-nums">
					{@render gram('C', 'text-chart-carbs', macros.carbsG)}
					{@render gram('F', 'text-chart-fat', macros.fatG)}
					{@render gram('P', 'text-chart-protein', macros.proteinG)}
				</p>
			</Collapsible.Content>
		</Collapsible.Root>
	</li>
{/snippet}

{#snippet sectionHeading(section: FoodSection)}
	<div class="flex min-h-11 items-center gap-2 border-t text-sm">
		{#if status === 'asking' && context.meals.length > 0}
			<MealPicker
				inline
				disabled={pending}
				bind:mealId={() => mealIdOf(section), (mealId) => picked.set(section.key, mealId)}
			/>
		{:else}
			<span class="min-w-0 truncate font-semibold">{section.meal ?? m['chat.noMeal']()}</span>
		{/if}
		{#if section.eatenAt}
			<span class="text-xs text-muted-foreground">{whenLabel(section.eatenAt)}</span>
		{/if}
		<span class="ms-auto text-xs whitespace-nowrap text-muted-foreground tabular-nums">
			{formatNumber(kcalOf(section.foods.filter((food) => counted.includes(food))))} kcal
		</span>
	</div>
{/snippet}

{#if foods.length > 0}
	<ProposalCard
		title={m['chat.logFoodsTitle']()}
		description={describe()}
		confirmLabel={m['chat.logFoods']({ count: toLog.length })}
		doneLabel={m['chat.logged']()}
		blocked={toLog.length === 0}
		{pending}
		{status}
		onconfirm={log}
		oncancel={cancel}
	>
		<FoodCard
			food={{ ...mix, productName: m['chat.logFoodsTitle'](), brands: null }}
			quantityG={mix.quantityG}
		/>
		<div>
			{#each sections as section (section.key)}
				{#if sections.length > 1}{@render sectionHeading(section)}{/if}
				<ul>
					{#each section.foods as food (food.toolCallId)}
						{@render foodRow(food)}
					{/each}
				</ul>
			{/each}
		</div>
		{#if arriving && pending}{@render estimating()}{/if}
		{#if notLogged.length > 0}
			<p class="text-xs wrap-anywhere text-muted-foreground">
				{m['chat.foodsLeftOut']({ foods: notLogged.map(({ input }) => input.name).join(', ') })}
			</p>
		{/if}
		<!-- One meal for every food. With several, each heading holds its own picker. -->
		{#if status === 'asking' && (sections.length === 1 || context.meals.length === 0)}
			<MealPicker
				disabled={pending}
				bind:mealId={() => mealIdOf(sections[0]), (mealId) => picked.set(sections[0].key, mealId)}
			/>
		{/if}
	</ProposalCard>
{:else if arriving}
	<Bubble.Root variant="ghost">
		<Bubble.Content>{@render estimating()}</Bubble.Content>
	</Bubble.Root>
{/if}
{#if failed}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.createFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
