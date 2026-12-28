<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { NutritionStatus } from '#lib/domain/nutrition/status.js';

	type Props = { status: NutritionStatus; class?: string; strokeWidth?: number };
	let { status, class: className = 'size-3', strokeWidth }: Props = $props();
</script>

{#if status.kind === 'on-target'}
	<CheckIcon class={className} {strokeWidth} />
{:else if status.kind === 'off-target'}
	{#if status.direction === 'over'}
		<ArrowUpIcon class={className} {strokeWidth} />
	{:else}
		<ArrowDownIcon class={className} {strokeWidth} />
	{/if}
{/if}
