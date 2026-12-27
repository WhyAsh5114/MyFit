<script lang="ts">
	import { untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { BarChart, Rect } from 'layerchart';
	import { chartTween } from '#lib/components/chart-motion.svelte.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { NutritionStatus } from '#lib/domain/nutrition/status.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	type DayBalance = {
		/** Calories left to the goal; negative once the day is over it. */
		left: number;
		status: NutritionStatus;
	};
	type Props = {
		before: DayBalance;
		after: DayBalance;
		beforeLabel: string;
	};
	let { before, after, beforeLabel }: Props = $props();

	/** The least each side of the goal spans, so a day a few kcal off doesn't fill its bar. */
	const MIN_SPAN_KCAL = 250;

	/** Height of a bar, inside the taller goal line. */
	const BAR = 10;

	// Both rows share a scale, or their lengths could not be compared. The 10% keeps the longer bar
	// off the edge.
	let values = $derived({
		before: before.left,
		after: after.left,
		span: Math.max(MIN_SPAN_KCAL, Math.abs(before.left), Math.abs(after.left)) * 1.1
	});

	// The bars and their scale move together, so the chart draws tweened values instead of animating
	// each bar itself. Like the Diary gauge, it starts at the first values, not at zero.
	const shown = new Tween(untrack(() => values));
	$effect(() => {
		void shown.set(values, chartTween.current);
	});

	let rows = $derived([
		{ key: 'before' as const, label: beforeLabel, balance: before, emphasized: false },
		{
			key: 'after' as const,
			label: m['foodDiary.balance.after'](),
			balance: after,
			emphasized: true
		}
	]);

	const isOver = ({ left }: DayBalance) => left < 0;
</script>

<div class="flex flex-col gap-2">
	{#each rows as { key, label, balance, emphasized } (key)}
		{@const { left, status } = balance}
		{@const flaggedOver = status.kind === 'off-target' && status.direction === 'over'}
		<div class="flex flex-col gap-0.5">
			<div class="flex flex-wrap items-center justify-between gap-x-2 text-sm">
				<span class={emphasized ? 'font-medium' : 'text-muted-foreground'}>{label}</span>
				<span
					class={cn(
						'flex items-center gap-1 tabular-nums',
						emphasized ? 'font-semibold' : 'text-muted-foreground',
						status.kind === 'off-target' && 'text-warning-ink',
						status.kind === 'on-target' && 'text-success-ink'
					)}
				>
					{#if status.kind === 'on-target'}
						<CheckIcon class="size-3.5" />
					{:else if status.kind === 'off-target'}
						{#if status.direction === 'over'}
							<ArrowUpIcon class="size-3.5" />
						{:else}
							<ArrowDownIcon class="size-3.5" />
						{/if}
					{/if}
					{formatNumber(Math.abs(left))}
					{isOver(balance) ? m['foodDiary.gaugeOver']() : m['foodDiary.gaugeLeft']()}
				</span>
			</div>
			<!-- The text above says the same, so the chart is decorative. -->
			<Chart.Container config={{}} class="aspect-auto h-4.5 w-full" aria-hidden="true">
				<BarChart
					data={[{ key, left: shown.current[key] }]}
					orientation="horizontal"
					x="left"
					y="key"
					xDomain={[-shown.current.span, shown.current.span]}
					xNice={false}
					bandPadding={0}
					padding={0}
					axis={false}
					grid={false}
					rule={false}
					highlight={false}
					tooltipContext={false}
					props={{
						bars: {
							height: BAR,
							radius: BAR / 2,
							strokeWidth: 0,
							fill: flaggedOver ? 'var(--warning)' : 'var(--chart-consumed)',
							fillOpacity: emphasized ? 1 : 0.4
						}
					}}
				>
					{#snippet belowMarks({ context })}
						<Rect
							x={0}
							y={(context.height - BAR) / 2}
							width={context.width}
							height={BAR}
							rx={BAR / 2}
							class="fill-muted"
						/>
					{/snippet}
					{#snippet aboveMarks({ context })}
						<!-- The goal. -->
						<Rect
							x={context.xScale(0) - 1}
							y={0}
							width={2}
							height={context.height}
							class="fill-foreground"
						/>
					{/snippet}
				</BarChart>
			</Chart.Container>
		</div>
	{/each}
	<p class="-mt-1 label-mono text-center" aria-hidden="true">{m['foodDiary.balance.goal']()}</p>
</div>
