<script lang="ts">
	import { GOAL_PARTS, type GoalPart } from './goal-parts.js';

	let { part }: { part: GoalPart } = $props();
	const Icon = $derived(GOAL_PARTS[part].icon);
</script>

<span
	class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted"
	aria-hidden="true"
>
	<Icon class="size-5" />
</span>
