<!-- What the fixed amount adds to the day's goal. It is set in the goal, so there is nothing to edit here. -->
<script lang="ts">
	import { BarChart } from 'layerchart';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Row } from '@myfit/shared/client';
	import { resolve } from '$app/paths';
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import { formatSignedKcal } from '#lib/features/food-diary/goal/labels.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		open: boolean;
		/** The day's fixed-amount entry. */
		entry: Row<'ActivityEntry'>;
		activityEntries: Row<'ActivityEntry'>[];
		macroMetrics: Row<'MacroMetrics'> | null;
		macroTargets: Row<'MacroTargets'> | null;
	};
	let {
		open = $bindable(false),
		entry,
		activityEntries,
		macroMetrics,
		macroTargets
	}: Props = $props();

	/** The goal before food, which adds a little for digesting it. Null until the body metrics are set. */
	const stats = $derived.by(() => {
		if (!macroMetrics) return null;
		return calculateDailyNutritionStats({
			metrics: macroMetrics,
			weeklyCaloricChange: macroTargets?.weeklyCaloricChange ?? 0,
			activityEntries
		});
	});

	/** The rest of the goal, a row for each part that isn't zero. */
	const others = $derived.by(() => {
		if (!stats) return [];
		return [
			{
				label: m['foodDiary.goal.body'](),
				kcal: stats.bmr,
				value: `${formatNumber(stats.bmr)}${m['foodDiary.kcalUnit']()}`
			},
			...[
				{
					label: m['foodDiary.fixedActivity.logged'](),
					kcal: stats.caloriesBurned - entry.calories
				},
				{ label: m['foodDiary.goal.weightChange'](), kcal: stats.dailyCaloricChange }
			].map((part) => ({ ...part, value: formatSignedKcal(part.kcal) }))
		].filter(({ kcal }) => Math.round(kcal) !== 0);
	});
</script>

{#snippet row(label: string, value: string, swatch: string)}
	<div class="flex min-h-9 items-center gap-2">
		<span class={['size-2 shrink-0 rounded-[2px]', swatch]} aria-hidden="true"></span>
		{label}
		<span class="ml-auto tabular-nums">{value}</span>
	</div>
{/snippet}

<ResponsiveDialog
	bind:open
	title={m['foodDiary.activity.dailyFixed']()}
	description={m['foodDiary.fixedActivity.description']()}
>
	<div class="flex flex-col gap-4 text-sm">
		<p class="flex items-baseline justify-center gap-1.5 tabular-nums">
			<span class="text-4xl font-semibold tracking-tight">{formatNumber(entry.calories)}</span>
			<span class="text-muted-foreground">{m['foodDiary.fixedActivity.perDay']()}</span>
		</p>

		{#if stats}
			<!-- The rows below say the same, so the chart is decorative. -->
			<Chart.Container config={{}} class="aspect-auto h-11 w-full" aria-hidden="true">
				<BarChart
					data={[
						{
							key: 'goal',
							rest: Math.max(0, stats.calorieGoal - entry.calories),
							fixed: entry.calories
						}
					]}
					orientation="horizontal"
					y="key"
					series={[
						{ key: 'rest', color: 'var(--muted)' },
						{ key: 'fixed', color: 'var(--primary)' }
					]}
					seriesLayout="stack"
					stackPadding={3}
					xNice={false}
					bandPadding={0}
					padding={0}
					axis={false}
					grid={false}
					rule={false}
					highlight={false}
					tooltipContext={false}
					props={{ bars: { radius: 8, rounded: 'all', strokeWidth: 0 } }}
				/>
			</Chart.Container>

			<div>
				<div class="text-muted-foreground">
					{#each others as { label, value } (label)}
						{@render row(label, value, 'border bg-muted')}
					{/each}
				</div>
				{@render row(
					m['foodDiary.fixedActivity.label'](),
					formatSignedKcal(entry.calories),
					'bg-primary'
				)}
				<div class="mt-1 flex min-h-11 items-center border-t font-semibold">
					{m['foodDiary.fixedActivity.total']()}
					<span class="ml-auto tabular-nums">
						{formatNumber(stats.calorieGoal)}{m['foodDiary.kcalUnit']()}
					</span>
				</div>
			</div>
		{/if}
	</div>
	{#snippet footer()}
		<Button variant="outline" href={resolve('food-diary/goal/activity')}>
			{m['foodDiary.fixedActivity.change']()}<ChevronRightIcon />
		</Button>
	{/snippet}
</ResponsiveDialog>
