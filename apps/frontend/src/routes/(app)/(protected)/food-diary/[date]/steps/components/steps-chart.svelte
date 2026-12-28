<script lang="ts">
	import { getLocalTimeZone, parseDate } from '@internationalized/date';
	import { BarChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** Oldest first; the last one is the day on screen. */
		days: { day: string; steps: number | null }[];
	};
	let { days }: Props = $props();

	const weekday = (day: string) => formatDate(parseDate(day).toDate(getLocalTimeZone()), 'weekday');

	let rows = $derived(
		days.map(({ day, steps }, index) => ({
			index,
			label: weekday(day),
			steps: steps ?? 0,
			opacity: index === days.length - 1 ? 1 : 0.35
		}))
	);
	type StepsRow = (typeof rows)[number];

	let summary = $derived(
		days
			.filter(({ steps }) => steps !== null)
			.map(({ day, steps }) => `${weekday(day)} ${formatNumber(steps ?? 0)}`)
			.join(', ')
	);
</script>

<Chart.Container
	config={{}}
	class="aspect-auto h-44 w-full"
	role="img"
	aria-label="{m['foodDiary.steps.week']()}: {summary}"
>
	<BarChart
		data={rows}
		x="index"
		y="steps"
		yDomain={[0, Math.max(1, ...rows.map((row) => row.steps))]}
		yNice={false}
		bandPadding={0.2}
		padding={{ top: 20, right: 0, bottom: 22, left: 0 }}
		grid={false}
		rule={false}
		axis="x"
		highlight={false}
		tooltipContext={false}
		labels={{
			offset: 6,
			// A day without a count has no bar, so it gets no 0 either.
			format: (steps: number) => (steps > 0 ? formatNumber(steps) : ''),
			class: 'fill-muted-foreground text-[11px] tabular-nums'
		}}
		props={{
			bars: {
				radius: 4,
				strokeWidth: 0,
				fill: 'var(--primary)',
				opacity: (row: StepsRow) => row.opacity
			},
			xAxis: {
				ticks: rows.map((row) => row.index),
				format: (index: number) => rows[index].label
			}
		}}
	/>
</Chart.Container>
