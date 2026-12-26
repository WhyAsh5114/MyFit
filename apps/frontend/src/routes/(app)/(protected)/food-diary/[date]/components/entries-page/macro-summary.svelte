<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Row } from '@myfit/shared/client';
	import type { NutritionStatus } from '#lib/domain/nutrition/status.js';
	import type { Macros } from '#lib/domain/nutrition/portion.js';
	import { macroGramTargets } from '#lib/domain/nutrition/macro-targets.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import CalorieGauge from './calorie-gauge.svelte';

	type Props = {
		eaten: Macros;
		/** The day's calorie allowance, or null without a goal. */
		target: number | null;
		status: NutritionStatus;
		macroTargets: Row<'MacroTargets'> | null;
		/** Opens the breakdown. Left out without a goal, when the button sets one instead. */
		onOpenBreakdown?: () => void;
	};
	let { eaten, target, status, macroTargets, onOpenBreakdown }: Props = $props();

	// Every row shows, goal or not, so the summary keeps its height; a row without a target has an
	// empty bar.
	let rows = $derived.by(() => {
		const targets = macroGramTargets(macroTargets, target);
		return [
			{ key: 'calories', label: m['foodDiary.calories'](), amount: eaten.kcal, target, kcal: true },
			{ key: 'carbs', label: m['macro.carbs'](), amount: eaten.carbsG, target: targets.carbsG },
			{ key: 'fat', label: m['macro.fat'](), amount: eaten.fatG, target: targets.fatG },
			{
				key: 'protein',
				label: m['macro.protein'](),
				amount: eaten.proteinG,
				target: targets.proteinG
			}
		] as const;
	});

	// Amber only when the day is actually off target, not for every bit of overage.
	let caloriesFlagged = $derived(status.kind === 'off-target' && status.direction === 'over');

	// Full class names, so Tailwind finds them.
	const dotColor = {
		calories: 'bg-chart-consumed',
		carbs: 'bg-chart-carbs',
		fat: 'bg-chart-fat',
		protein: 'bg-chart-protein'
	};
	const barColor = {
		calories: '*:data-[slot=progress-indicator]:bg-chart-consumed',
		carbs: '*:data-[slot=progress-indicator]:bg-chart-carbs',
		fat: '*:data-[slot=progress-indicator]:bg-chart-fat',
		protein: '*:data-[slot=progress-indicator]:bg-chart-protein'
	};

	function unit(row: (typeof rows)[number]) {
		const kcal = 'kcal' in row;
		if (row.target === null) return kcal ? m['foodDiary.kcalUnit']() : m['foodDiary.macroGrams']();
		const goal = formatNumber(row.target);
		return kcal
			? m['foodDiary.caloriesOfGoal']({ target: goal })
			: m['foodDiary.macroOfTarget']({ target: goal });
	}
</script>

<!-- With large text the bars can't fit beside the gauge, so they wrap under it instead of shrinking. -->
<div class="flex w-full flex-wrap items-center justify-center gap-4">
	<div class="flex shrink-0 flex-col items-center pb-2.5">
		<CalorieGauge consumed={eaten.kcal} {target} {eaten} {status} />
		<!-- Sits below the arc; pb-2.5 above keeps the 44px tap area inside the carousel slide. -->
		{#if onOpenBreakdown}
			<Button
				variant="outline"
				size="xs"
				onclick={onOpenBreakdown}
				aria-label={m['foodDiary.goalBreakdown.open']()}
				class="-mt-2 rounded-full"
			>
				{m['foodDiary.goalBreakdown.button']()}
				<ChevronRightIcon />
			</Button>
		{:else}
			<!-- Body is all a first goal needs, so it opens straight away. -->
			<Button size="xs" href={resolve('food-diary/goal/body')} class="-mt-2 rounded-full">
				{m['foodDiary.setGoal']()}
				<ChevronRightIcon />
			</Button>
		{/if}
	</div>
	<div class="flex min-w-32 flex-1 flex-col gap-2.5">
		{#each rows as row (row.key)}
			<div class="flex flex-col gap-1">
				<div class="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
					<span class="flex items-center gap-1.5 text-muted-foreground">
						<span class={cn('size-2 shrink-0 rounded-[2px]', dotColor[row.key])}></span>
						{row.label}
					</span>
					<span class="tabular-nums">
						{formatNumber(row.amount)}<span class="text-muted-foreground">{unit(row)}</span>
					</span>
				</div>
				<Progress
					value={row.target === null ? 0 : Math.min(row.amount, row.target)}
					max={row.target || 1}
					class={cn(
						'h-1.5',
						row.key === 'calories' && caloriesFlagged
							? '*:data-[slot=progress-indicator]:bg-warning'
							: barColor[row.key]
					)}
					aria-label={row.label}
				/>
			</div>
		{/each}
	</div>
</div>
