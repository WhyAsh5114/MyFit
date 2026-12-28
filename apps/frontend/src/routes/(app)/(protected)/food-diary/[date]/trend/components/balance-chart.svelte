<script lang="ts">
	import { BarChart, Spline } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { AverageBalance, DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import { BALANCE_COLORS, balanceColor } from '../../components/balance-color.js';

	type Day = { date: Date; balance: DayBalance | null; movingAverage: AverageBalance | null };
	type Props = {
		days: Day[];
		/** The day the user tapped, as `YYYY-MM-DD`. */
		selected: string | null;
		onselect: (day: string) => void;
	};
	let { days, selected, onselect }: Props = $props();

	/** Up to this many, each day has its own label, and there is no line: their average is the number above. */
	let few = $derived(days.length <= 7);

	const over = (balance: { eaten: number; goal: number | null } | null) =>
		balance && balance.goal !== null ? balance.eaten - balance.goal : null;

	/** Behind the line, the days step back. A tapped day always stands out. */
	function opacity(day: string | undefined) {
		if (selected !== null) return selected === day ? 1 : 0.3;
		return few ? 1 : 0.5;
	}

	let rows = $derived(
		days.map(({ date, balance, movingAverage }, index) => ({
			index,
			date,
			day: balance?.day,
			balance: over(balance) ?? 0,
			average: over(movingAverage),
			color: balanceColor(balance),
			opacity: opacity(balance?.day)
		}))
	);
	type DayRow = (typeof rows)[number];

	// At least 300 kcal each way, so a day a few kcal off stays a small bar, and a little room
	// between the longest bar and the labels.
	let domain = $derived.by(() => {
		const values = rows.map((row) => row.balance);
		return [Math.min(-300, ...values) * 1.08, Math.max(300, ...values) * 1.08];
	});

	/** Counted back from the last day, so the latest one is always named. */
	let ticks = $derived.by(() => {
		if (few) return rows.map((row) => row.index);
		const step = days.length > 30 ? 28 : 7;
		return rows.map((row) => row.index).filter((index) => (days.length - 1 - index) % step === 0);
	});

	function kcalLabel(kcal: number) {
		if (kcal === 0) return m['foodDiary.trend.goal']();
		return kcal > 0 ? `+${formatNumber(kcal)}` : `−${formatNumber(-kcal)}`;
	}
</script>

<!-- The container hides rules, because a grid usually draws them; the goal's is the only line here. -->
<Chart.Container
	config={{}}
	class="aspect-auto h-52 w-full [&_.lc-rule-y-line:not(.lc-grid-y-rule)]:stroke-1"
	role="img"
	aria-label={m['foodDiary.trend.chartLabel']()}
>
	<BarChart
		data={rows}
		x="index"
		y="balance"
		yDomain={domain}
		grid={false}
		c="color"
		cDomain={BALANCE_COLORS}
		cRange={BALANCE_COLORS}
		bandPadding={few ? 0.35 : 0.25}
		padding={{ top: 8, right: few ? 4 : 16, bottom: 22, left: 40 }}
		rule={{ y: 0, x: false, class: 'stroke-muted-foreground/60' }}
		highlight={false}
		tooltipContext={{
			mode: 'band',
			onclick: (_, { data }: { data: DayRow }) => data.day && onselect(data.day)
		}}
		props={{
			bars: {
				radius: few ? 4 : 1,
				strokeWidth: 0,
				opacity: (row: DayRow) => row.opacity
			},
			xAxis: {
				ticks,
				format: (index: number) => formatDate(rows[index].date, few ? 'weekday' : 'short')
			},
			yAxis: { ticks: 3, format: kcalLabel }
		}}
	>
		{#snippet aboveMarks()}
			{#if !few}
				<!-- An outline in the page's color keeps the line apart from the bars it crosses. Without its
				     own data, the line would split in two by the color of the bars. -->
				{#each ['stroke-background stroke-5', 'stroke-foreground stroke-2'] as stroke (stroke)}
					<Spline
						data={rows}
						y="average"
						defined={(row: DayRow) => row.average !== null}
						class={cn('pointer-events-none', stroke)}
					/>
				{/each}
			{/if}
		{/snippet}
		<!-- The number above the chart changes to the tapped day's instead. -->
		{#snippet tooltip()}{/snippet}
	</BarChart>
</Chart.Container>
