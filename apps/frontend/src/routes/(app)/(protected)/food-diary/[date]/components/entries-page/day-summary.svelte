<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { resolve } from '$app/paths';
	import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date';
	import type { Row } from '@myfit/shared/client';
	import BotMessageSquareIcon from '@lucide/svelte/icons/bot-message-square';
	import ShareIcon from '@lucide/svelte/icons/share';
	import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import {
		calorieStatus,
		goalDirection,
		type NutritionStatus
	} from '#lib/domain/nutrition/status.js';
	import { totalMacros } from '#lib/domain/nutrition/portion.js';
	import { micronutrientSummary } from '#lib/domain/nutrition/micronutrients.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import CalorieGoalBreakdown from './calorie-goal-breakdown.svelte';
	import MacroSummary from './macro-summary.svelte';
	import MicronutrientSummary from './micronutrient-summary.svelte';
	import SummaryPages from './summary-pages.svelte';

	type Props = {
		foodEntries?: Row<'FoodEntry'>[];
		activityEntries?: Row<'ActivityEntry'>[];
		selectedDay: CalendarDate;
		macroMetrics: Row<'MacroMetrics'> | null;
		macroTargets: Row<'MacroTargets'> | null;
		activityPreferences: Row<'ActivityPreferences'> | null;
	};
	let {
		foodEntries,
		activityEntries,
		selectedDay,
		macroMetrics,
		macroTargets,
		activityPreferences
	}: Props = $props();

	let weeklyCaloricChange = $derived(macroTargets?.weeklyCaloricChange ?? 0);

	const breakdown = new HistoryOverlay('calorie-goal-breakdown');

	// A day is finished once it is in the past; today is still in progress.
	let daysFromToday = $derived(selectedDay.compare(today(getLocalTimeZone())));
	let finished = $derived(daysFromToday < 0);

	// Null until the body metrics for a calorie goal are set.
	let stats = $derived.by(() => {
		if (!macroMetrics) return null;
		return calculateDailyNutritionStats({
			metrics: macroMetrics,
			weeklyCaloricChange,
			foodEntries,
			activityEntries
		});
	});

	let eaten = $derived(totalMacros(foodEntries ?? []));
	let target = $derived(stats?.calorieGoal ?? null);

	let status = $derived.by((): NutritionStatus => {
		if (target === null) return { kind: 'neutral' };
		return calorieStatus({
			consumed: eaten.kcal,
			target,
			goal: goalDirection(weeklyCaloricChange),
			finished
		});
	});

	let micronutrients = $derived(micronutrientSummary(foodEntries ?? [], macroMetrics, target));
</script>

{#snippet macros()}
	<MacroSummary
		{eaten}
		{target}
		{status}
		{macroTargets}
		onOpenBreakdown={stats ? () => (breakdown.open = true) : undefined}
	/>
{/snippet}
<!-- Three rows of two per page keeps a micronutrient page no taller than the gauge. -->
{#snippet microsFirst()}
	<MicronutrientSummary rows={micronutrients.slice(0, 6)} />
{/snippet}
{#snippet microsSecond()}
	<MicronutrientSummary rows={micronutrients.slice(6)} />
{/snippet}

<div class="flex flex-col gap-4">
	<SummaryPages
		label={m['foodDiary.summaryPages']()}
		pages={[
			{ label: m['foodDiary.summaryMacros'](), content: macros },
			{
				label: m['foodDiary.summaryMicronutrientsPage']({ page: 1, pages: 2 }),
				content: microsFirst
			},
			{
				label: m['foodDiary.summaryMicronutrientsPage']({ page: 2, pages: 2 }),
				content: microsSecond
			}
		]}
	/>

	<!-- The day's actions sit between its summary and its meals, like Add manually and Scan barcode on Add food. -->
	<div class="grid grid-cols-[1fr_auto] gap-2">
		<Button href={resolve('chat')} class="h-11">
			{m['foodDiary.logWithChat']()}<BotMessageSquareIcon />
		</Button>
		<Button
			variant="outline"
			size="icon"
			href={resolve(`food-diary/${selectedDay.toString()}/share`)}
			aria-label={m['foodDiary.share.open']()}
			class="size-11"
		>
			<ShareIcon />
		</Button>
	</div>
</div>

{#if stats && macroMetrics}
	<CalorieGoalBreakdown
		bind:open={() => breakdown.open, (open) => (breakdown.open = open)}
		{stats}
		{macroMetrics}
		activityType={activityPreferences?.adjustmentType ?? 'Manual'}
		isToday={daysFromToday === 0}
	/>
{/if}
