<script lang="ts">
	import { getLocalTimeZone, type CalendarDate } from '@internationalized/date';
	import ChartColumnIcon from '@lucide/svelte/icons/chart-column';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { BarChart } from 'layerchart';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { averageBalance, type DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
	import { finishedDays } from '#lib/features/food-diary/calorie-balance/days.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { BALANCE_COLORS, balanceColor } from '../balance-color.js';
	import BalanceStatus from '../balance-status.svelte';

	type Props = {
		/** The diary day on screen. */
		selectedDay: CalendarDate;
		/** The 7 finished days up to it, with null for one without food. */
		week: (DayBalance | null)[];
	};
	let { selectedDay, week }: Props = $props();

	let average = $derived(averageBalance(week));
	let bars = $derived.by(() => {
		const { from } = finishedDays(selectedDay, week.length);
		return week.map((balance, index) => ({
			index,
			date: from.add({ days: index }).toDate(getLocalTimeZone()),
			balance: balance && balance.goal !== null ? balance.eaten - balance.goal : 0,
			color: balanceColor(balance)
		}));
	});
	/** Both sides of the goal get the same height, and a day a few kcal off stays a small bar. */
	let span = $derived(Math.max(250, ...bars.map((bar) => Math.abs(bar.balance))));
</script>

{#snippet trend()}
	<Button
		variant="outline"
		size="xs"
		href={resolve(`food-diary/${selectedDay.toString()}/trend`)}
		class="rounded-full"
	>
		{m['breadcrumb.trend']()}
		<ChevronRightIcon />
	</Button>
{/snippet}

<!-- pb-2.5 keeps the button's 44px tap area inside the carousel slide. -->
{#if average}
	<div class="flex w-full items-center gap-4 pb-2.5">
		<div class="flex min-w-0 flex-1 flex-col items-start gap-1">
			<span class="label-mono">{m['foodDiary.average.title']()}</span>
			<!-- On a narrow phone the goal goes to the next line whole. -->
			<span class="tabular-nums">
				<span class="text-2xl font-semibold tracking-tight">
					{formatNumber(average.eaten)}
				</span><span
					class={['text-xs text-muted-foreground', average.goal !== null && 'inline-block']}
				>
					{average.goal === null
						? m['foodDiary.kcalUnit']()
						: m['foodDiary.caloriesOfGoal']({ target: formatNumber(average.goal) })}
				</span>
			</span>
			{#if average.goal !== null}
				<BalanceStatus {...average} goal={average.goal} unit />
			{/if}
			{#if average.days < week.length}
				<span class="text-xs text-muted-foreground">
					{m['foodDiary.average.daysLogged']({ days: average.days, total: week.length })}
				</span>
			{/if}
			<div class="mt-2">{@render trend()}</div>
		</div>
		{#if average.goal !== null}
			<!-- The status beside it says the same, so the chart is decorative. -->
			<Chart.Container
				config={{}}
				class="aspect-auto h-32 w-1/2 shrink-0 [&_.lc-rule-y-line:not(.lc-grid-y-rule)]:stroke-1"
				aria-hidden="true"
			>
				<BarChart
					data={bars}
					x="index"
					y="balance"
					yDomain={[-span, span]}
					yNice={false}
					c="color"
					cDomain={BALANCE_COLORS}
					cRange={BALANCE_COLORS}
					bandPadding={0.3}
					padding={{ top: 0, right: 0, bottom: 20, left: 0 }}
					axis="x"
					grid={false}
					rule={{ y: 0, x: false, class: 'stroke-muted-foreground/60' }}
					highlight={false}
					tooltipContext={false}
					props={{
						bars: { radius: 3, strokeWidth: 0 },
						xAxis: {
							ticks: bars.map((bar) => bar.index),
							format: (index: number) => formatDate(bars[index].date, 'weekdayLetter')
						}
					}}
				/>
			</Chart.Container>
		{/if}
	</div>
{:else}
	<Empty.Root class="gap-2 p-0 pb-2.5">
		<Empty.Header class="gap-1">
			<Empty.Media variant="icon" class="mb-1"><ChartColumnIcon /></Empty.Media>
			<Empty.Title class="text-sm">{m['foodDiary.average.empty']()}</Empty.Title>
			<Empty.Description class="text-xs">
				{m['foodDiary.average.emptyDescription']()}
			</Empty.Description>
		</Empty.Header>
		{@render trend()}
	</Empty.Root>
{/if}
