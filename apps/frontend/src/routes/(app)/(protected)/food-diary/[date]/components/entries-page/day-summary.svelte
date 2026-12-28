<script lang="ts">
	import { getLocalTimeZone, isToday, type CalendarDate } from '@internationalized/date';
	import type { Row } from '@myfit/shared/client';
	import type { DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
	import { judgeDay } from '#lib/domain/nutrition/day-verdict.js';
	import { totalMacros } from '#lib/domain/nutrition/portion.js';
	import { micronutrientSummary } from '#lib/domain/nutrition/micronutrients.js';
	import { isFinishedDay } from '#lib/features/food-diary/_common/selected-day.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import AverageSummary from './average-summary.svelte';
	import CalorieGoalBreakdown from './calorie-goal-breakdown.svelte';
	import MacroSummary from './macro-summary.svelte';
	import MicronutrientSummary from './micronutrient-summary.svelte';
	import SummaryPages from './summary-pages.svelte';

	type Props = {
		foodEntries: Row<'FoodEntry'>[];
		activityEntries: Row<'ActivityEntry'>[];
		selectedDay: CalendarDate;
		macroMetrics: Row<'MacroMetrics'> | null;
		macroTargets: Row<'MacroTargets'> | null;
		activityPreferences: Row<'ActivityPreferences'> | null;
		/** The 7 finished days up to this one, with null for one without food. */
		week: (DayBalance | null)[];
	};
	let {
		foodEntries,
		activityEntries,
		selectedDay,
		macroMetrics,
		macroTargets,
		activityPreferences,
		week
	}: Props = $props();

	const breakdown = new HistoryOverlay('calorie-goal-breakdown');

	let { stats, status } = $derived(
		judgeDay({
			macroMetrics,
			macroTargets,
			foodEntries,
			activityEntries,
			finished: isFinishedDay(selectedDay)
		})
	);

	let eaten = $derived(totalMacros(foodEntries));
	let target = $derived(stats?.calorieGoal ?? null);
	let micronutrients = $derived(micronutrientSummary(foodEntries, macroMetrics, target));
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
{#snippet average()}
	<AverageSummary {selectedDay} {week} />
{/snippet}
<!-- Three rows of two per page keeps a micronutrient page no taller than the gauge. -->
{#snippet microsFirst()}
	<MicronutrientSummary rows={micronutrients.slice(0, 6)} />
{/snippet}
{#snippet microsSecond()}
	<MicronutrientSummary rows={micronutrients.slice(6)} />
{/snippet}

<div>
	<SummaryPages
		label={m['foodDiary.summaryPages']()}
		pages={[
			{ label: m['foodDiary.summaryMacros'](), content: macros },
			{ label: m['foodDiary.average.title'](), content: average },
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
</div>

{#if stats && macroMetrics}
	<CalorieGoalBreakdown
		bind:open={() => breakdown.open, (open) => (breakdown.open = open)}
		{stats}
		{macroMetrics}
		activityType={activityPreferences?.adjustmentType ?? 'Manual'}
		isToday={isToday(selectedDay, getLocalTimeZone())}
	/>
{/if}
