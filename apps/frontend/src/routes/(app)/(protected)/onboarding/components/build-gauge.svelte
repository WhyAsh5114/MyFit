<script lang="ts">
	import favicon from '#lib/assets/favicon.webp';
	import { chartTween } from '#lib/components/chart-motion.svelte.js';
	import { calculateActivityCalories } from '#lib/domain/nutrition/activity-calories.js';
	import type { Goal } from '#lib/features/food-diary/goal/schema.js';
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { untrack } from 'svelte';
	import { Tween } from 'svelte/motion';

	type Props = {
		/** Each step adds its piece: rest, activity, weight change, then the macros. */
		step: number;
		goal: Goal;
	};
	let { step, goal }: Props = $props();

	/** The end of the gauge while the goal is smaller, so its pieces visibly add up. */
	const FULL_KCAL = 3000;
	/** Steps to draw for Steps from my phone, whose real number isn't known yet. */
	const EXAMPLE_STEPS = 10_000;

	const hasSteps = $derived(
		goal.activity.adjustmentType === 'Dynamic' && (step === 2 || step === 4)
	);

	const pieces = $derived.by(() => {
		const stats = goalStats(goal);
		const rest = step > 0 ? (stats?.bmr ?? 0) : 0;
		const activity = step > 1 ? (stats?.caloriesBurned ?? 0) : 0;
		const change = step > 2 ? goal.weightChange.weeklyCaloricChange / 7 : 0;
		const total = Math.max(0, rest + activity + change);
		return {
			rest,
			activity,
			change,
			total,
			steps:
				hasSteps && goal.body
					? calculateActivityCalories({ ...goal.body, stepCount: EXAMPLE_STEPS })
					: 0,
			/** 1 when the arc shows the macros rather than where the calories come from. */
			macros: step > 3 ? 1 : 0,
			scale: Math.max(FULL_KCAL, (rest + activity + Math.max(0, change)) * 1.08)
		};
	});

	/** Each macro's share of the goal, in percent. Grams are turned into their calories' share. */
	const shares = $derived.by(() => {
		const { quantifier, carbsG, fatG, proteinG } = goal.macros;
		const parts = [carbsG ?? 0, fatG ?? 0, proteinG ?? 0];
		const [carbs, fat, protein] =
			quantifier === 'Percentage' ? parts : [parts[0] * 4, parts[1] * 9, parts[2] * 4];
		const total = Math.max(1, carbs + fat + protein);
		return { carbs: carbs / total, fat: fat / total, protein: protein / total };
	});

	const shown = new Tween(untrack(() => ({ ...pieces, ...shares })));
	$effect(() => {
		void shown.set({ ...pieces, ...shares }, chartTween.current);
	});

	const label = $derived.by(() => {
		if (hasSteps) return m['onboarding.kcalPlusSteps']();
		if (step === 1) return m['onboarding.kcalAtRest']();
		if (step === 2) return m['onboarding.kcalWithActivity']();
		return m['foodDiary.goalBreakdown.kcalGoal']();
	});

	/** Between two pieces, in kcal of the gauge's own scale. */
	const GAP = 0.006;
	const RADIUS = 84;

	/** A point on the 270° sweep that opens at the bottom, like the diary's gauge. */
	function point(fraction: number, radius: number) {
		const angle = ((-135 + 270 * Math.max(0, Math.min(1, fraction))) * Math.PI) / 180;
		return `${100 + radius * Math.sin(angle)} ${100 - radius * Math.cos(angle)}`;
	}
	function arc(from: number, to: number, radius = RADIUS) {
		if (to - from < 0.002) return '';
		const large = (to - from) * 270 > 180 ? 1 : 0;
		return `M${point(from, radius)}A${radius} ${radius} 0 ${large} 1 ${point(to, radius)}`;
	}

	const at = $derived.by(() => {
		const { scale, rest, activity, total, carbs, fat, steps } = shown.current;
		return {
			rest: rest / scale,
			burned: (rest + activity) / scale,
			total: total / scale,
			carbs: (total * carbs) / scale,
			fat: (total * (carbs + fat)) / scale,
			steps: (total + steps) / scale
		};
	});
	const sources = $derived(1 - shown.current.macros);
</script>

<div class="relative size-full" style:view-transition-name="calorie-gauge">
	<svg viewBox="0 0 200 200" class="size-full overflow-visible" fill="none" aria-hidden="true">
		<path d={arc(0, 1)} class="stroke-muted" stroke-width="14" />
		<g stroke-width="14" opacity={sources}>
			<path d={arc(0, at.rest - GAP)} class="stroke-foreground/30" />
			<path d={arc(at.rest, at.burned - GAP)} class="stroke-foreground/60" />
			{#if shown.current.change > 0}
				<path d={arc(at.burned, at.total)} class="stroke-primary/35" />
				<path d={arc(at.burned, at.total, 96)} class="stroke-primary" stroke-width="4" />
			{:else if shown.current.change < 0}
				<!-- The deficit is cut back out of what is burned. -->
				<path d={arc(at.total, at.burned)} class="stroke-muted/75" stroke-width="15" />
				<path
					d={arc(at.total + 0.008, at.burned, 96)}
					class="stroke-foreground/55"
					stroke-width="4"
					stroke-dasharray="6 5"
				/>
			{/if}
		</g>
		<g stroke-width="14" opacity={shown.current.macros}>
			<path d={arc(0, at.carbs - GAP)} class="stroke-chart-carbs" />
			<path d={arc(at.carbs, at.fat - GAP)} class="stroke-chart-fat" />
			<path d={arc(at.fat, at.total)} class="stroke-chart-protein" />
		</g>
		{#if shown.current.steps > 1}
			<path
				d={arc(at.total + 0.012, at.steps)}
				class="animate-pulse stroke-primary motion-reduce:animate-none"
				stroke-width="14"
				stroke-dasharray="3 5"
			/>
		{/if}
		{#if Math.abs(shown.current.change) > 2 && at.total > 0}
			<path
				d="M{point(at.total, 73)}L{point(at.total, 97)}"
				class="stroke-foreground"
				stroke-width="3.5"
			/>
		{/if}
	</svg>
	<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
		{#if step === 0}
			<img src={favicon} alt="" class="size-16" />
		{:else}
			<p class="text-4xl leading-none font-semibold tracking-tight tabular-nums">
				{formatNumber(shown.current.total)}
			</p>
			<!-- Too small to read at the size the gauge has beside a title. -->
			<p class={['mt-1.5 text-xs text-muted-foreground', step === 3 && 'invisible']}>{label}</p>
		{/if}
	</div>
</div>
