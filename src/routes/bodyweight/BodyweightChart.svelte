<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import type { BodyweightMeasurement } from '$lib/utils/bodyweight';
	import { LineController, LineElement, LinearScale, PointElement, TimeScale, Tooltip, Chart } from 'chart.js';
	import 'chartjs-adapter-date-fns';
	Chart.register(Tooltip, LineController, LineElement, PointElement, LinearScale, TimeScale);

	type ChartPoint = BodyweightMeasurement & { average: number };
	type PropsType = { points: ChartPoint[]; xUnit: 'day' | 'week' | 'month' };
	let { points, xUnit }: PropsType = $props();

	let chart: Chart<'line', { x: Date; y: number }[]>;
	let chartCanvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		if (chartCanvas === undefined) return;
		if (chart) chart.destroy();

		const style = getComputedStyle(document.body);
		const primaryColor = style.getPropertyValue('--primary').split(' ').join(', ');
		const secondaryColor = style.getPropertyValue('--secondary').split(' ').join(', ');

		chart = new Chart(chartCanvas, {
			type: 'line',
			data: {
				datasets: [
					{
						label: 'Measurements',
						data: points.map((point) => ({ x: point.date, y: point.weight })),
						borderColor: `hsl(${secondaryColor})`,
						borderWidth: 1,
						pointRadius: 3,
						pointHoverRadius: 5,
						tension: 0
					},
					{
						label: '7-day average',
						data: points.map((point) => ({ x: point.date, y: point.average })),
						borderColor: `hsl(${primaryColor})`,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 4,
						tension: 0.35
					}
				]
			},
			options: {
				interaction: { mode: 'index', intersect: false },
				scales: {
					x: {
						type: 'time',
						time: { unit: xUnit },
						ticks: { maxTicksLimit: 8 }
					}
				},
				plugins: {
					legend: { display: true }
				}
			}
		});
	});
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Bodyweight trend</Card.Title>
	</Card.Header>
	<Card.Content>
		<canvas bind:this={chartCanvas} height="240"></canvas>
	</Card.Content>
</Card.Root>
