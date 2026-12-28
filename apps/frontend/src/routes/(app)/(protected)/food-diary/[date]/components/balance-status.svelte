<script lang="ts">
	import type { NutritionStatus } from '#lib/domain/nutrition/status.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import StatusIcon from './status-icon.svelte';

	type Props = {
		eaten: number;
		goal: number;
		status: NutritionStatus;
		/** Write `kcal` after the number, where nothing beside it does. */
		unit?: boolean;
		class?: string;
	};
	let { eaten, goal, status, unit = false, class: className }: Props = $props();

	/** From the rounded numbers, so it matches the two on screen beside it. */
	let over = $derived(Math.round(eaten) - Math.round(goal));
	let amount = $derived(`${formatNumber(Math.abs(over))}${unit ? m['foodDiary.kcalUnit']() : ''}`);
</script>

<span
	class={cn(
		'flex items-center gap-0.5 text-xs',
		status.kind === 'off-target' && 'font-medium text-warning-ink',
		status.kind === 'on-target' && 'font-medium text-success-ink',
		status.kind === 'neutral' && 'text-muted-foreground',
		className
	)}
>
	<StatusIcon {status} />
	{over > 0 ? m['foodDiary.amountOver']({ amount }) : m['foodDiary.amountUnder']({ amount })}
</span>
