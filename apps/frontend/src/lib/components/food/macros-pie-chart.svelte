<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { chartMotion } from '#lib/components/chart-motion.svelte.js';
	import { cn } from '#lib/utils.js';
	import { PieChart, Text } from 'layerchart';
	import { hasCalculationErrors } from '#lib/domain/nutrition/energy-check.js';
	import { formatNumber } from '#lib/format.js';

	let { carbs, fat, protein, kcal }: { carbs: number; fat: number; protein: number; kcal: number } =
		$props();

	let chartData = $derived([
		{ macro: 'carbs', value: carbs, color: 'var(--chart-carbs)' },
		{ macro: 'fat', value: fat, color: 'var(--chart-fat)' },
		{ macro: 'protein', value: protein, color: 'var(--chart-protein)' }
	]);

	const chartConfig = {
		macro: { label: 'Macro' },
		carbs: { label: m['macro.carbs'](), color: 'var(--chart-carbs)' },
		fat: { label: m['macro.fat'](), color: 'var(--chart-fat)' },
		protein: { label: m['macro.protein'](), color: 'var(--chart-protein)' }
	} satisfies Chart.ChartConfig;
</script>

<Chart.Container config={chartConfig} class="aspect-square h-18">
	<PieChart
		data={chartData}
		key="macro"
		value="value"
		c="color"
		innerRadius={36}
		padding={6}
		props={{ pie: { motion: chartMotion.current } }}
	>
		{#snippet aboveMarks()}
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
		{/snippet}
		{#snippet tooltip()}
			<Chart.Tooltip hideLabel />
		{/snippet}
	</PieChart>
</Chart.Container>
