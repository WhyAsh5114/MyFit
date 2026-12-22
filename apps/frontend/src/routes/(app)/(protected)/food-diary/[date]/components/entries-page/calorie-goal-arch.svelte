<script lang="ts">
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { chartTween } from '#lib/components/chart-motion.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Arc, PieChart } from 'layerchart';
	import { untrack } from 'svelte';
	import { prefersReducedMotion, Tween } from 'svelte/motion';
	import type { DailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		stats: DailyNutritionStats;
		/** Wait for the enclosing drawer/dialog open animation to finish before sweeping the arc. */
		ready?: boolean;
		/** Static renders (e.g. share cards) disable the sweep, tooltips, and summary badge. */
		animated?: boolean;
		showBadge?: boolean;
		centerOverride?: { primary: string; secondary: string };
	};
	let { stats, ready = true, animated = true, showBadge = true, centerOverride }: Props = $props();

	type SegmentKey = 'bmr' | 'activity' | 'tef' | 'surplus' | 'deficit';

	/** Matches the Diary gauge's 270° sweep (−135° to +135° from 12 o'clock, open at the bottom). */
	const RANGE: [number, number] = [-135, 135];
	/** Sized for the `size-40` box: leaves room outside the arc for the tick and outer band. */
	const OUTER = 66;
	const THICKNESS = 10;
	const BAND_INNER = OUTER + 2;
	const BAND_OUTER = OUTER + 5;
	const BAND_MID = (BAND_INNER + BAND_OUTER) / 2;

	const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
	const END_ANGLE = toRadians(RANGE[1]);

	const chartConfig = {
		bmr: {
			label: m['foodDiary.goalBreakdown.bmr'](),
			color: 'color-mix(in oklab, var(--foreground) 30%, transparent)'
		},
		activity: {
			label: m['foodDiary.goalBreakdown.activity'](),
			color: 'color-mix(in oklab, var(--foreground) 60%, transparent)'
		},
		tef: {
			label: m['foodDiary.goalBreakdown.tef'](),
			color: 'color-mix(in oklab, var(--foreground) 90%, transparent)'
		},
		surplus: {
			label: m['foodDiary.goalBreakdown.dailySurplus'](),
			color: 'color-mix(in oklab, var(--primary) 30%, transparent)'
		},
		deficit: {
			label: m['foodDiary.goalBreakdown.dailyDeficit'](),
			color: 'color-mix(in oklab, var(--foreground) 55%, transparent)'
		}
	} satisfies Chart.ChartConfig;

	// Sweep sequentially from −135° to +135° once the drawer has settled (layerchart's own Pie
	// motion starts at 0 rad / 12 o'clock and runs immediately on mount).
	const progress = new Tween(
		untrack(() => (!animated || ready || prefersReducedMotion.current ? 1 : 0))
	);
	$effect(() => {
		if (!animated) return;
		if (ready) {
			void progress.set(1, chartTween.current);
		}
	});

	let tdee = $derived(stats.bmr + stats.caloriesBurned + stats.tef.total);
	let scale = $derived(Math.max(tdee, stats.calorieGoal, 1));
	let dailyChange = $derived(Math.round(stats.dailyCaloricChange));

	/** Where `kcal` falls along the 270° sweep, in radians. */
	const angleOf = (kcal: number) =>
		toRadians(RANGE[0] + ((RANGE[1] - RANGE[0]) * Math.max(0, Math.min(scale, kcal))) / scale);

	let revealed = $derived(scale * (animated ? progress.current : 1));
	let sweepEndAngle = $derived(angleOf(revealed));

	type ChartSlice = {
		segment: SegmentKey | 'track';
		value: number;
		color: string;
		props?: { tooltip?: boolean };
	};

	let chartData = $derived.by((): ChartSlice[] => {
		const raw: ChartSlice[] = [
			{ segment: 'bmr', value: stats.bmr, color: 'var(--color-bmr)' },
			{ segment: 'activity', value: stats.caloriesBurned, color: 'var(--color-activity)' },
			{ segment: 'tef', value: stats.tef.total, color: 'var(--color-tef)' },
			...(dailyChange > 0
				? [
						{
							segment: 'surplus' as const,
							value: stats.dailyCaloricChange,
							color: 'var(--color-surplus)'
						}
					]
				: [])
		];

		let remaining = revealed;
		const slices: ChartSlice[] = [];
		for (const item of raw) {
			if (item.value <= 0 || remaining <= 0) continue;
			const shown = Math.min(item.value, remaining);
			slices.push({ segment: item.segment, value: shown, color: item.color });
			remaining -= shown;
		}

		const unrevealed = Math.max(0, scale - revealed);
		if (unrevealed > 0.01) {
			slices.push({
				segment: 'track',
				value: unrevealed,
				color: 'var(--muted)',
				props: { tooltip: false }
			});
		}

		return slices.length > 0
			? slices
			: [{ segment: 'track', value: 1, color: 'var(--muted)', props: { tooltip: false } }];
	});

	/** Radial tick marks the calorie goal on a cut, or where TDEE ends on a bulk. */
	let tickAngle = $derived.by(() => {
		if (dailyChange === 0) return null;
		const at = dailyChange < 0 ? stats.calorieGoal : tdee;
		const fraction = at / scale;
		if (fraction <= 0.02 || fraction >= 0.98) return null;
		const angle = angleOf(at);
		return sweepEndAngle >= angle ? angle : null;
	});

	/** Dashed outer band on a cut, revealed as the sweep passes the calorie goal. */
	let deficitRange = $derived.by(() => {
		if (dailyChange >= 0) return null;
		const start = angleOf(stats.calorieGoal) + 0.03;
		const end = Math.min(END_ANGLE, sweepEndAngle);
		return end > start ? { start, end } : null;
	});

	let deficitDashes = $derived.by(() => {
		if (!deficitRange) return [];
		const dashRad = 5 / BAND_MID;
		const gapRad = 4 / BAND_MID;
		const dashes: { start: number; end: number }[] = [];
		for (let cursor = deficitRange.start; cursor < deficitRange.end; cursor += dashRad + gapRad) {
			const end = Math.min(cursor + dashRad, deficitRange.end);
			if (end - cursor > 0.015) dashes.push({ start: cursor, end });
		}
		return dashes;
	});

	let surplusBand = $derived.by(() => {
		if (dailyChange <= 0) return null;
		const start = angleOf(tdee);
		const end = Math.min(END_ANGLE, sweepEndAngle);
		return end - start > 0.01 ? { start, end } : null;
	});

	function formatSignedKcal(value: number) {
		const rounded = Math.round(value);
		if (rounded === 0) return `${formatNumber(0)}${m['foodDiary.kcalUnit']()}`;
		const abs = formatNumber(Math.abs(value));
		return rounded > 0
			? m['foodDiary.goalBreakdown.plusKcal']({ kcal: abs })
			: m['foodDiary.goalBreakdown.minusKcal']({ kcal: abs });
	}

	/** Full (un-tweened) labels, swatches and values shown in the tap/hover tooltip. */
	let segmentInfo = $derived<
		Record<SegmentKey, { label: string; formatted: string; swatchClass: string }>
	>({
		bmr: {
			label: m['foodDiary.goalBreakdown.bmr'](),
			formatted: `${formatNumber(stats.bmr)}${m['foodDiary.kcalUnit']()}`,
			swatchClass: 'bg-foreground/30'
		},
		activity: {
			label: m['foodDiary.goalBreakdown.activity'](),
			formatted: formatSignedKcal(stats.caloriesBurned),
			swatchClass: 'bg-foreground/60'
		},
		tef: {
			label: m['foodDiary.goalBreakdown.tef'](),
			formatted: formatSignedKcal(stats.tef.total),
			swatchClass: 'bg-foreground/90'
		},
		surplus: {
			label: m['foodDiary.goalBreakdown.dailySurplus'](),
			formatted: formatSignedKcal(stats.dailyCaloricChange),
			swatchClass: 'bg-primary'
		},
		deficit: {
			label: m['foodDiary.goalBreakdown.dailyDeficit'](),
			formatted: formatSignedKcal(stats.dailyCaloricChange),
			swatchClass: 'border-[1.5px] border-dashed border-foreground/55'
		}
	});

	let summaryText = $derived.by(() => {
		const burned = formatNumber(tdee);
		if (dailyChange < 0) {
			return m['foodDiary.goalBreakdown.summaryDeficit']({
				burned,
				change: formatNumber(Math.abs(stats.dailyCaloricChange))
			});
		}
		if (dailyChange > 0) {
			return m['foodDiary.goalBreakdown.summarySurplus']({
				burned,
				change: formatNumber(Math.abs(stats.dailyCaloricChange))
			});
		}
		return m['foodDiary.goalBreakdown.summaryMaintain']({ burned });
	});
</script>

<div class={cn('flex flex-col items-center', showBadge && 'pb-2')}>
	<div class="relative size-40 shrink-0">
		<Chart.Container config={chartConfig} class="size-full" aria-hidden="true">
			<PieChart
				data={chartData}
				key="segment"
				value="value"
				c="color"
				range={RANGE}
				outerRadius={OUTER}
				innerRadius={-THICKNESS}
				padAngle={0.02}
				padding={0}
				tooltipContext={animated ? undefined : false}
				props={{ pie: { motion: 'none', sort: null } }}
			>
				{#snippet aboveMarks()}
					{#each deficitDashes as dash (dash.start)}
						<Arc
							startAngle={dash.start}
							endAngle={dash.end}
							innerRadius={BAND_INNER}
							outerRadius={BAND_OUTER}
							cornerRadius={1.5}
							class="pointer-events-none fill-foreground/55"
						/>
					{/each}
					{#if deficitRange}
						<Arc
							startAngle={deficitRange.start}
							endAngle={deficitRange.end}
							innerRadius={BAND_INNER - 2}
							outerRadius={BAND_OUTER + 6}
							tooltip={animated}
							data={{ segment: 'deficit', value: Math.abs(stats.dailyCaloricChange) }}
							class="fill-transparent"
						/>
					{/if}
					{#if surplusBand}
						<Arc
							startAngle={surplusBand.start}
							endAngle={surplusBand.end}
							innerRadius={BAND_INNER}
							outerRadius={BAND_OUTER + 0.5}
							cornerRadius={1.75}
							tooltip={animated}
							data={{ segment: 'surplus', value: stats.dailyCaloricChange }}
							class="fill-primary"
						/>
					{/if}
					{#if tickAngle !== null}
						<Arc
							startAngle={tickAngle - 0.02}
							endAngle={tickAngle + 0.02}
							innerRadius={OUTER - THICKNESS - 3}
							outerRadius={BAND_OUTER + 1}
							class="pointer-events-none fill-foreground"
						/>
					{/if}
				{/snippet}
				{#snippet tooltip()}
					{#if animated}
						<Chart.Tooltip hideLabel>
							{#snippet formatter({ item })}
								{@const entry = segmentInfo[item.key as SegmentKey]}
								{#if entry}
									<span
										class={cn('size-2 shrink-0 rounded-[2px]', entry.swatchClass)}
										aria-hidden="true"
									></span>
									<div class="flex flex-1 items-center justify-between gap-3 leading-none">
										<span class="text-muted-foreground">{entry.label}</span>
										<span class="font-medium text-foreground tabular-nums">{entry.formatted}</span>
									</div>
								{/if}
							{/snippet}
						</Chart.Tooltip>
					{/if}
				{/snippet}
			</PieChart>
		</Chart.Container>

		<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
			<p class="text-3xl leading-none font-semibold tracking-tight tabular-nums">
				{centerOverride ? centerOverride.primary : formatNumber(stats.calorieGoal)}
			</p>
			<p class="mt-1 text-xs text-muted-foreground">
				{centerOverride ? centerOverride.secondary : m['foodDiary.goalBreakdown.kcalGoal']()}
			</p>
		</div>
	</div>

	{#if showBadge}
		<Badge
			variant="outline"
			class="-mt-2 bg-muted/50 font-normal whitespace-nowrap text-muted-foreground tabular-nums"
		>
			{summaryText}
		</Badge>
	{/if}
</div>
