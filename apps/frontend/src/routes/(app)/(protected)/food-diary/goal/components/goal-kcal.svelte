<script lang="ts">
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import type { Goal } from '#lib/features/food-diary/goal/schema.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';

	let { goal }: { goal: Goal } = $props();
	const stats = $derived(goalStats(goal));
</script>

{#if stats}
	<span class="tabular-nums">{formatNumber(stats.calorieGoal)}</span>
	<span class="text-base font-normal text-muted-foreground">
		kcal
		<!-- The steps come on top, by an amount nobody knows yet. -->
		{#if goal.activity.adjustmentType === 'Dynamic'}{m['foodDiary.goal.plusSteps']()}{/if}
	</span>
{:else}
	{m['foodDiary.goal.pending']()}
{/if}
