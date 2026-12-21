<script lang="ts">
	import { KCAL_PER_GRAM } from '#lib/domain/nutrition/constants.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		consumed: number;
		target: number;
		carbsG: number;
		fatG: number;
		proteinG: number;
	};
	let { consumed, target, carbsG, fatG, proteinG }: Props = $props();

	const RADIUS = 46;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
	const ARC_LENGTH = CIRCUMFERENCE * 0.75; // 270° sweep, open at the bottom
	const GAP = 3;

	let remaining = $derived(Math.max(0, target - consumed));

	let segments = $derived.by(() => {
		const carbsKcal = carbsG * KCAL_PER_GRAM.carbs;
		const fatKcal = fatG * KCAL_PER_GRAM.fat;
		const proteinKcal = proteinG * KCAL_PER_GRAM.protein;
		const macroTotal = carbsKcal + fatKcal + proteinKcal;
		if (macroTotal <= 0 || target <= 0) return [];

		const filledArc = Math.min(1, consumed / target) * ARC_LENGTH;
		const parts = [
			{ key: 'carbs', color: 'var(--chart-carbs)', raw: (filledArc * carbsKcal) / macroTotal },
			{ key: 'fat', color: 'var(--chart-fat)', raw: (filledArc * fatKcal) / macroTotal },
			{ key: 'protein', color: 'var(--chart-protein)', raw: (filledArc * proteinKcal) / macroTotal }
		].filter((part) => part.raw > 0);

		let offset = 0;
		return parts.map((part, index) => {
			const length = Math.max(0, part.raw - (index < parts.length - 1 ? GAP : 0));
			const start = offset;
			offset += part.raw;
			return { key: part.key, color: part.color, length, start };
		});
	});
</script>

<!-- Decorative mirror of the Diary summary gauge; the readout beside it carries the same numbers. -->
<div class="relative size-20 shrink-0 sm:size-24 lg:size-28">
	<svg viewBox="0 0 120 120" class="size-full" aria-hidden="true">
		<circle
			cx="60"
			cy="60"
			r={RADIUS}
			fill="none"
			stroke="var(--foreground)"
			stroke-opacity="0.24"
			stroke-width="10"
			stroke-dasharray="{ARC_LENGTH} {CIRCUMFERENCE}"
			transform="rotate(135 60 60)"
		/>
		<g transform="rotate(135 60 60)">
			{#each segments as seg, index (seg.key)}
				<circle
					cx="60"
					cy="60"
					r={RADIUS}
					fill="none"
					class="origin-center motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-out motion-safe:fill-mode-both motion-safe:zoom-in-95 motion-safe:fade-in"
					style:animation-delay={`${index * 80}ms`}
					stroke={seg.color}
					stroke-width="10"
					stroke-dasharray="{seg.length} {CIRCUMFERENCE}"
					stroke-dashoffset={-seg.start}
				/>
			{/each}
		</g>
		<rect
			x="99"
			y="58.5"
			width="16"
			height="3"
			rx="1"
			fill="var(--foreground)"
			transform="rotate(45 60 60)"
		/>
	</svg>

	<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
		<span class="text-lg leading-none font-semibold tracking-tight tabular-nums sm:text-xl">
			{formatNumber(remaining)}
		</span>
		<span class="mt-1 text-[10px] text-muted-foreground sm:text-[11px]">
			{m['foodDiary.gaugeLeft']()}
		</span>
	</div>
</div>
