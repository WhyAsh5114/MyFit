<script lang="ts">
	import { getLocalTimeZone, parseDate } from '@internationalized/date';
	import ChartColumnIcon from '@lucide/svelte/icons/chart-column';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import {
		AVERAGE_DAYS,
		averageBalance,
		movingAverage,
		type AverageBalance,
		type DayBalance
	} from '#lib/domain/nutrition/calorie-balance.js';
	import { weightChangeLabel } from '#lib/features/food-diary/goal/labels.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import BalanceStatus from '../components/balance-status.svelte';
	import BalanceChart from './components/balance-chart.svelte';
	import { TREND_DAYS } from './components/trend-days.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** The day the user tapped in the chart. Another range or day clears it. */
	let selected = $derived.by<string | null>(() => {
		void data.balances;
		return null;
	});

	const dateBefore = (days: number) => parseDate(data.lastDay).subtract({ days });
	const shortDate = (days: number) =>
		formatDate(dateBefore(days).toDate(getLocalTimeZone()), 'short');
	/** `Dec 20 – Dec 26`, from how many days before the last day each end is. */
	const rangeLabel = (from: number, to: number) => `${shortDate(from)} – ${shortDate(to)}`;

	const average = $derived(averageBalance(data.balances.slice(-data.count)));
	const days = $derived.by(() => {
		const averages = movingAverage(data.balances, data.count);
		return data.balances.slice(-data.count).map((balance, index) => ({
			date: dateBefore(data.count - 1 - index).toDate(getLocalTimeZone()),
			balance,
			movingAverage: averages[index]
		}));
	});
	const selectedDay = $derived(days.find(({ balance }) => balance && balance.day === selected));

	type ListRow = {
		label: string;
		/** Under `food-diary/`. */
		path: string;
		balance: DayBalance | AverageBalance | null;
	};
	/** The days themselves for 7 days, else the averages of 7 days at a time, latest first. */
	const rows = $derived.by((): ListRow[] => {
		if (data.count === AVERAGE_DAYS) {
			return days
				.map(({ date, balance }, index) => ({
					label: formatDate(date, 'day'),
					path: dateBefore(data.count - 1 - index).toString(),
					balance
				}))
				.toReversed();
		}
		return Array.from({ length: Math.floor(data.count / AVERAGE_DAYS) }, (_, week) => {
			const before = week * AVERAGE_DAYS;
			const end = data.balances.length - before;
			return {
				label: rangeLabel(before + AVERAGE_DAYS - 1, before),
				path: `${dateBefore(before).toString()}/trend`,
				balance: averageBalance(data.balances.slice(end - AVERAGE_DAYS, end))
			};
		});
	});

	function changeRange(value: string) {
		// Tapping the range on screen again turns it off, which would leave none.
		if (!value) return;
		void goto(resolve(`food-diary/${page.params.date}/trend?days=${value}`), {
			replace: true,
			reset: false
		});
	}
</script>

<ToggleGroup.Root
	type="single"
	variant="outline"
	class="w-full"
	aria-label={m['foodDiary.trend.range']()}
	bind:value={() => String(data.count), changeRange}
>
	{#each TREND_DAYS as count (count)}
		<ToggleGroup.Item value={String(count)} class="flex-1 bg-card">
			{m['foodDiary.trend.days']({ days: count })}
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>

{#if !average}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon"><ChartColumnIcon /></Empty.Media>
			<Empty.Title>{m['foodDiary.trend.empty']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.trend.emptyDescription']()}</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	{@const shown = selectedDay?.balance ?? average}
	<!-- The average, or the day tapped in the chart. Both take the same height, so the chart stays put. -->
	<div class="flex items-center justify-between gap-4 pt-2">
		<div class="flex min-w-0 flex-col gap-1" aria-live="polite">
			<p class="label-mono">
				{#if selectedDay}
					{formatDate(selectedDay.date, 'day')}
				{:else}
					{m['foodDiary.trend.averageDay']()} · {rangeLabel(data.count - 1, 0)}
				{/if}
			</p>
			<p class="tabular-nums">
				<span class="text-3xl font-semibold tracking-tight">{formatNumber(shown.eaten)}</span><span
					class="text-sm text-muted-foreground"
				>
					{shown.goal === null
						? m['foodDiary.kcalUnit']()
						: m['foodDiary.caloriesOfGoal']({ target: formatNumber(shown.goal) })}
				</span>
			</p>
			<div class="flex min-h-5 flex-wrap items-center gap-x-3 text-sm">
				{#if shown.goal !== null}
					<BalanceStatus {...shown} goal={shown.goal} unit class="text-sm" />
				{/if}
				{#if !selectedDay && average.days < data.count}
					<span class="text-muted-foreground">
						{m['foodDiary.average.daysLogged']({ days: average.days, total: data.count })}
					</span>
				{/if}
			</div>
		</div>
		{#if selectedDay?.balance}
			<Button
				variant="outline"
				size="xs"
				class="rounded-full"
				href={resolve(`food-diary/${selectedDay.balance.day}`)}
			>
				{m['foodDiary.trend.openDay']()}
				<ChevronRightIcon />
			</Button>
		{/if}
	</div>

	{#if average.goal !== null}
		<div class="flex flex-col gap-2">
			<BalanceChart
				{days}
				{selected}
				onselect={(day) => (selected = selected === day ? null : day)}
			/>
			{#if data.count > AVERAGE_DAYS}
				<p class="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
					<span class="w-4 border-t-2 border-foreground"></span>
					{m['foodDiary.average.title']()}
				</p>
			{/if}
		</div>

		{#if average.burned !== null && average.status.kind !== 'neutral'}
			<div
				class="flex items-center justify-between gap-4 rounded-xl border bg-card px-4 py-3 text-sm"
			>
				<div class="flex flex-col gap-0.5">
					<span class="font-medium">{m['foodDiary.trend.weightChange']()}</span>
					<span class="text-xs text-muted-foreground">
						{m['foodDiary.trend.weightChangeDetail']({
							goal: weightChangeLabel(average.weeklyCaloricChange)
						})}
					</span>
				</div>
				<span class="shrink-0 tabular-nums">
					{weightChangeLabel((average.eaten - average.burned) * 7)}
				</span>
			</div>
		{/if}
	{/if}

	<h2 class="mt-2 label-mono">
		{data.count === AVERAGE_DAYS
			? m['foodDiary.trend.daysHeading']()
			: m['foodDiary.trend.weeksHeading']()}
	</h2>
	<div class="flex flex-col divide-y overflow-hidden rounded-xl border bg-card">
		{#each rows as { label, path, balance } (path)}
			<Item.Root class="flex-nowrap gap-3 rounded-none border-0 px-4 py-3">
				{#snippet child({ props })}
					<a href={resolve(`food-diary/${path}`)} {...props}>
						<Item.Content class="min-w-0 gap-0.5">
							<span class="font-medium">{label}</span>
							<span class="text-xs text-muted-foreground tabular-nums">
								{#if !balance}
									{m['foodDiary.trend.nothingLogged']()}
								{:else}
									{formatNumber(balance.eaten)}{balance.goal === null
										? m['foodDiary.kcalUnit']()
										: m['foodDiary.caloriesOfGoal']({ target: formatNumber(balance.goal) })}
								{/if}
							</span>
						</Item.Content>
						{#if balance && balance.goal !== null}
							<BalanceStatus {...balance} goal={balance.goal} />
						{/if}
						<ChevronRightIcon class="size-4 text-muted-foreground" />
					</a>
				{/snippet}
			</Item.Root>
		{/each}
	</div>
{/if}
