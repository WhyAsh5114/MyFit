<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { chartMotion } from '#lib/components/chart-motion.svelte.js';
	import { cn } from '#lib/utils.js';
	import { PieChart, Text } from 'layerchart';
	import { hasCalculationErrors } from '#lib/domain/nutrition/energy-check.js';
	import { formatNumber } from '#lib/format.js';

	type Props = {
		carbs: number;
		fat: number;
		protein: number;
		kcal: number;
		/**
		 * A small ring for a row in a list, with no kcal in the middle and no tooltip. With `share`
		 * (0 to 1), the ring fills clockwise from the top only that far, in the macro colours, on a
		 * grey track: the food's part of a whole, such as a recipe.
		 */
		compact?: boolean;
		share?: number;
	};
	let { carbs, fat, protein, kcal, compact = false, share }: Props = $props();

	let chartData = $derived.by(() => {
		const macros = [
			{ macro: 'carbs', value: carbs, color: 'var(--chart-carbs)' },
			{ macro: 'fat', value: fat, color: 'var(--chart-fat)' },
			{ macro: 'protein', value: protein, color: 'var(--chart-protein)' }
		];
		if (share === undefined) return macros;
		// The macros split the filled part; a track-coloured slice is the rest of the whole.
		const grams = carbs + fat + protein;
		const filled = Math.min(Math.max(share, 0), 1);
		return [
			...macros.map((item) => ({ ...item, value: grams > 0 ? (item.value / grams) * filled : 0 })),
			{ macro: 'rest', value: grams > 0 ? 1 - filled : 1, color: 'var(--border)' }
		];
	});

	const chartConfig = {
		macro: { label: 'Macro' },
		carbs: { label: m['macro.carbs'](), color: 'var(--chart-carbs)' },
		fat: { label: m['macro.fat'](), color: 'var(--chart-fat)' },
		protein: { label: m['macro.protein'](), color: 'var(--chart-protein)' }
	} satisfies Chart.ChartConfig;
</script>

<Chart.Container config={chartConfig} class={cn('aspect-square', compact ? 'h-7' : 'h-18')}>
	<PieChart
		data={chartData}
		key="macro"
		value="value"
		c="color"
		innerRadius={compact ? -4 : 36}
		padding={compact ? 0 : 6}
		props={{
			// The share ring keeps its slices in order (carbs, fat, protein, then the rest), so it
			// fills from the top; by default the pie sorts slices by size.
			pie: { motion: chartMotion.current, ...(share !== undefined && { sort: null }) }
		}}
	>
		{#snippet aboveMarks()}
			{#if !compact}
				<Text
					value={formatNumber(kcal)}
					textAnchor="middle"
					verticalAnchor="end"
					class="fill-foreground text-lg! font-bold tabular-nums"
				/>
				<Text
					value="kcal"
					textAnchor="middle"
					verticalAnchor="end"
					class={cn('fill-muted-foreground! text-muted-foreground', {
						'fill-warning!': hasCalculationErrors(kcal, carbs, protein, fat)
					})}
					dy={14}
				/>
			{/if}
		{/snippet}
		{#snippet tooltip()}
			{#if !compact}<Chart.Tooltip hideLabel />{/if}
		{/snippet}
	</PieChart>
</Chart.Container>
