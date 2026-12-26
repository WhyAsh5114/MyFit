<script lang="ts">
	import { chartTween } from '#lib/components/chart-motion.svelte.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { untrack } from 'svelte';
	import { Tween } from 'svelte/motion';

	type Props = {
		/** Today's bodyweight, in the user's unit. */
		bodyweight: number;
		unit: string;
		/** The change a week, in the same unit. */
		perWeek: number;
		/** The fastest change usually advised in this direction, in the same unit, with its sign. */
		advised: number;
		/** The pace goes past what is advised. */
		flagged: boolean;
	};
	let { bodyweight, unit, perWeek, advised, flagged }: Props = $props();

	const WEEKS = 12;
	const START = 26;
	const END = 270;
	const MIDDLE = (START + END) / 2;

	const shown = new Tween(untrack(() => perWeek));
	$effect(() => {
		void shown.set(perWeek, chartTween.current);
	});

	// Losing starts higher up and gaining lower down, so the line has room either way.
	const startY = $derived(73 + 25 * Math.tanh(shown.current * 4));
	/** Where a pace ends. It flattens out for large changes, so every pace fits. */
	const endY = $derived(
		(pace: number) => startY - 44 * Math.tanh((pace * WEEKS) / (unit === 'lb' ? 24 : 11))
	);
	const curve = $derived((y: number) => {
		const rise = y - startY;
		return `M${START} ${startY}C${MIDDLE} ${startY + rise * 0.42} ${MIDDLE} ${startY + rise * 0.58} ${END} ${y}`;
	});

	const y = $derived(endY(shown.current));
	/** Past both the line and the advised area, so it covers neither. */
	const endLabelY = $derived.by(() => {
		const advisedY = endY(advised);
		return y > startY ? Math.max(y, advisedY) + 20 : Math.min(y, advisedY) - 13;
	});
	const weight = (value: number) => `${formatNumber(Math.max(0, value), 1)} ${unit}`;
</script>

<svg
	viewBox="0 0 328 150"
	class="w-full rounded-lg border bg-card"
	role="img"
	aria-label={m['onboarding.graphLabel']({
		weight: weight(bodyweight + perWeek * WEEKS),
		weeks: WEEKS
	})}
>
	{#if advised !== 0}
		<path d="{curve(endY(advised))}L{END} {startY}Z" class="fill-foreground/10" />
	{/if}
	<path
		d="M{START} {startY}H{END}"
		class="stroke-border"
		stroke-width="1.5"
		stroke-dasharray="4 5"
	/>
	<g class={['transition-colors duration-150', flagged ? 'text-warning' : 'text-primary']}>
		<path d={curve(y)} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
		<circle cx={END} cy={y} r="6.5" fill="currentColor" class="stroke-card" stroke-width="3" />
	</g>
	<circle cx={START} cy={startY} r="5" class="fill-foreground" />
	<g class="fill-foreground text-sm font-semibold tabular-nums">
		<text x="18" y={startY + (shown.current > 0 ? 20 : -14)}>{weight(bodyweight)}</text>
		<text x="312" y={endLabelY} text-anchor="end">
			{weight(bodyweight + shown.current * WEEKS)}
		</text>
	</g>
	<g class="fill-muted-foreground text-[11px]">
		<text x="18" y="142">{m['onboarding.graphToday']()}</text>
		<text x="312" y="142" text-anchor="end">{m['onboarding.graphWeeks']({ weeks: WEEKS })}</text>
		{#if advised !== 0}
			<rect x="98" y="133" width="10" height="10" rx="2" class="fill-foreground/20" />
			<text x="113" y="142">{m['onboarding.graphAdvised']()}</text>
		{/if}
	</g>
</svg>
