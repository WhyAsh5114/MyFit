<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { trpc } from '$lib/trpc/client.js';
	import type { RouterOutputs } from '$lib/trpc/router';
	import { getShortDateFromTimestamp } from '$lib/utils';
	import { cn } from '$lib/utils';
	import {
		getTrailingMovingAverage,
		getWeightChange,
		getWeeklyRateOfChange,
		type BodyweightMeasurement
	} from '$lib/utils/bodyweight';
	import LoaderCircleIcon from 'virtual:icons/lucide/loader-circle';
	import TrendingDownIcon from 'virtual:icons/lucide/trending-down';
	import TrendingUpIcon from 'virtual:icons/lucide/trending-up';
	import BodyweightChart from './BodyweightChart.svelte';

	type Timeframe = '30d' | '90d' | '6m' | 'all';

	const DAY_IN_MS = 24 * 60 * 60 * 1000;
	const timeframeOptions: { value: Timeframe; label: string }[] = [
		{ value: '30d', label: '30 days' },
		{ value: '90d', label: '90 days' },
		{ value: '6m', label: '6 months' },
		{ value: 'all', label: 'All' }
	];
	const timeframeDays: Record<Exclude<Timeframe, 'all'>, number> = {
		'30d': 30,
		'90d': 90,
		'6m': 182
	};

	let history = $state<RouterOutputs['workouts']['getBodyweightHistory'] | undefined>();
	let timeframe = $state<Timeframe>('90d');

	$effect(() => {
		loadHistory();
	});

	async function loadHistory() {
		history = await trpc().workouts.getBodyweightHistory.query();
	}

	let measurements = $derived<BodyweightMeasurement[]>(
		(history ?? []).map((workout) => ({
			date: new Date(workout.startedAt),
			weight: workout.userBodyweight
		}))
	);

	// The moving average is computed on the full history so the first point of
	// the selected timeframe is still smoothed by measurements before it.
	let chartPoints = $derived.by(() => {
		const movingAverages = getTrailingMovingAverage(measurements);
		const points = measurements.map((measurement, index) => ({
			...measurement,
			average: movingAverages[index].weight
		}));
		if (timeframe === 'all') return points;
		const since = new Date(Date.now() - timeframeDays[timeframe] * DAY_IN_MS);
		return points.filter((point) => point.date >= since);
	});

	let current = $derived(measurements.at(-1) ?? null);
	let change = $derived(getWeightChange(chartPoints));
	let rate = $derived(getWeeklyRateOfChange(chartPoints));

	function formatWeight(value: number) {
		return Number(value.toFixed(1)).toString();
	}

	function formatSigned(value: number, decimals: number) {
		const formatted = Math.abs(value).toFixed(decimals);
		if (value > 0) return `+${formatted}`;
		if (value < 0) return `-${formatted}`;
		return formatted;
	}
</script>

{#if history === undefined}
	<div class="flex items-center gap-2 p-4 text-sm text-muted-foreground">
		<LoaderCircleIcon class="animate-spin" />
		<span>Fetching bodyweight history...</span>
	</div>
{:else if history.length === 0}
	<Card.Root>
		<Card.Header>
			<Card.Title>No bodyweight data yet</Card.Title>
			<Card.Description>
				Your bodyweight is logged when you start a workout. Start one to see your trend here.
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<Button href="/workouts" variant="outline">Go to workouts</Button>
		</Card.Content>
	</Card.Root>
{:else}
	<div class="mb-2 flex flex-wrap gap-1">
		{#each timeframeOptions as { value, label }}
			<Button size="sm" variant={timeframe === value ? 'secondary' : 'outline'} onclick={() => (timeframe = value)}>
				{label}
			</Button>
		{/each}
	</div>

	<div class="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
		<Card.Root>
			<Card.Header class="pb-2">
				<Card.Description>Current</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if current}
					<div class="text-2xl font-semibold">{formatWeight(current.weight)}</div>
					<div class="text-xs text-muted-foreground">
						Last logged {getShortDateFromTimestamp(current.date.getTime())}
					</div>
				{:else}
					<div class="text-2xl font-semibold text-muted-foreground">—</div>
				{/if}
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header class="pb-2">
				<Card.Description>Change</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if change !== null}
					<div class={cn('flex items-center gap-1 text-2xl font-semibold', { 'text-muted-foreground': change === 0 })}>
						{formatSigned(change, 1)}
						{#if change < 0}
							<TrendingDownIcon class="h-5 w-5" />
						{:else if change > 0}
							<TrendingUpIcon class="h-5 w-5" />
						{/if}
					</div>
					<div class="text-xs text-muted-foreground">over the selected timeframe</div>
				{:else}
					<div class="text-2xl font-semibold text-muted-foreground">—</div>
					<div class="text-xs text-muted-foreground">needs at least two measurements</div>
				{/if}
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Header class="pb-2">
				<Card.Description>Rate</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if rate !== null}
					<div class={cn('flex items-center gap-1 text-2xl font-semibold', { 'text-muted-foreground': rate === 0 })}>
						{formatSigned(rate, 2)}
						{#if rate < 0}
							<TrendingDownIcon class="h-5 w-5" />
						{:else if rate > 0}
							<TrendingUpIcon class="h-5 w-5" />
						{/if}
					</div>
					<div class="text-xs text-muted-foreground">average change per week</div>
				{:else}
					<div class="text-2xl font-semibold text-muted-foreground">—</div>
					<div class="text-xs text-muted-foreground">needs at least two measurements</div>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>

	{#if chartPoints.length > 0}
		<BodyweightChart
			points={chartPoints}
			xUnit={timeframe === '30d' ? 'day' : timeframe === '90d' ? 'week' : 'month'}
		/>
	{:else}
		<Card.Root>
			<Card.Header>
				<Card.Title>No measurements in this timeframe</Card.Title>
				<Card.Description>Try a wider timeframe, or log your bodyweight at your next workout.</Card.Description>
			</Card.Header>
		</Card.Root>
	{/if}
{/if}
