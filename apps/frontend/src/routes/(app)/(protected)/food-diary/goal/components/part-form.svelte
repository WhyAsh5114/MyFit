<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { macroGramTargets } from '#lib/domain/nutrition/macro-targets.js';
	import type { Goal } from '#lib/features/food-diary/goal/schema.js';
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import { m } from '#lib/paraglide/messages.js';
	import { SaveIcon } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { SuperForm } from 'sveltekit-superforms';
	import GoalKcal from './goal-kcal.svelte';
	import { GOAL_PARTS, type GoalPart } from './goal-parts.js';
	import MacroSplit from './macro-split.svelte';
	import PartIcon from './part-icon.svelte';

	type Props = {
		part: GoalPart;
		enhance: SuperForm<Record<string, unknown>>['enhance'];
		/** The goal with what is typed here, to show what the change does. */
		goal: Goal;
		isSaving: boolean;
		children: Snippet;
	};
	let { part, enhance, goal, isSaving, children }: Props = $props();

	const kcal = $derived(goalStats(goal)?.calorieGoal ?? null);
</script>

<form use:enhance id="goal-{part}-form" class="flex grow flex-col gap-6" novalidate>
	<div class="flex items-center gap-3">
		<PartIcon {part} />
		<div class="flex min-w-0 flex-col gap-0.5">
			<h1 class="text-lg font-semibold">{GOAL_PARTS[part].title()}</h1>
			<p class="text-sm text-muted-foreground">{GOAL_PARTS[part].description()}</p>
		</div>
	</div>

	{@render children()}

	<div class="mt-auto flex flex-col gap-3">
		<div class="flex flex-col gap-3 border-t pt-4" data-testid="goal-result">
			<p class="flex flex-wrap items-baseline justify-between gap-x-3">
				<span class="text-sm text-muted-foreground">{m['foodDiary.goalBreakdown.title']()}</span>
				<span class={['font-semibold', kcal === null ? 'text-sm' : 'text-xl']}
					><GoalKcal {goal} /></span
				>
			</p>
			{#if part === 'macros'}
				<MacroSplit {kcal} macros={macroGramTargets(goal.macros, kcal)} />
			{/if}
		</div>
		<Button class="w-full" type="submit" disabled={isSaving}>
			{#if isSaving}
				<Spinner />
			{:else}
				{m['foodDiary.metrics.save']()}
				<SaveIcon />
			{/if}
		</Button>
	</div>
</form>
