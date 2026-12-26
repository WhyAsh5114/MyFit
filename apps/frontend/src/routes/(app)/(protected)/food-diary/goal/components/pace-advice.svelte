<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Item from '#lib/components/ui/item/index.js';
	import {
		GALLSTONE_KG,
		LOW_GOAL_KCAL,
		paceAdvice,
		VERY_LOW_GOAL_KCAL,
		type PaceAdvice
	} from '#lib/domain/nutrition/pace-advice.js';
	import type { Goal } from '#lib/features/food-diary/goal/schema.js';
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { InfoIcon } from '@lucide/svelte';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	let { goal }: { goal: Goal } = $props();

	const stats = $derived(goalStats(goal));
	const advice = $derived(
		goal.body &&
			stats &&
			paceAdvice({
				metrics: goal.body,
				weeklyCaloricChange: goal.weightChange.weeklyCaloricChange,
				calorieGoal: stats.calorieGoal
			})
	);

	const bodyweight = $derived(
		goal.body ? `${formatNumber(goal.body.bodyweight, 1)} ${goal.body.bodyweightUnit}` : ''
	);

	function text(advice: PaceAdvice): { title: string; detail: string } {
		switch (advice.kind) {
			case 'very-low-goal':
				return {
					title: m['foodDiary.pace.lowGoal']({ kcal: formatNumber(VERY_LOW_GOAL_KCAL) }),
					detail: m['foodDiary.pace.veryLowGoalDetail']()
				};
			case 'low-goal':
				return {
					title: m['foodDiary.pace.lowGoal']({ kcal: formatNumber(LOW_GOAL_KCAL) }),
					detail: m['foodDiary.pace.lowGoalDetail']()
				};
			case 'gallstones':
				return {
					title: m['foodDiary.pace.gallstones'](),
					detail: m['foodDiary.pace.gallstonesDetail']({ kg: formatNumber(GALLSTONE_KG, 1) })
				};
			case 'fast':
				return {
					title: m['foodDiary.pace.fast'](),
					detail: m['foodDiary.pace.fastDetail']({
						bodyweight,
						kg: formatNumber(advice.advisedKg, 1)
					})
				};
		}
	}

	const slide = $derived({ y: prefersReducedMotion.current ? 0 : 8, easing: cubicOut });
</script>

<!-- Always there, so a screen reader hears the advice as it appears. -->
<div role="status">
	{#if advice}
		{@const { title, detail } = text(advice)}
		<div in:fly={{ ...slide, duration: 250 }} out:fly={{ ...slide, duration: 150 }}>
			<Item.Root variant="outline" class="flex-nowrap items-start gap-3 rounded-xl bg-card px-3">
				{#snippet child({ props })}
					<a href={resolve('docs/pace')} {...props}>
						<InfoIcon class="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden="true" />
						<Item.Content class="min-w-0">
							<Item.Title>{title}</Item.Title>
							<!-- Never cut off: the default clamps to two lines. -->
							<Item.Description class="line-clamp-none text-xs">{detail}</Item.Description>
							<span class="mt-1 text-xs font-medium underline underline-offset-4">
								{m['foodDiary.pace.readWhy']()}
							</span>
						</Item.Content>
					</a>
				{/snippet}
			</Item.Root>
		</div>
	{/if}
</div>
