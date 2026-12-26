<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { macroGramTargets } from '#lib/domain/nutrition/macro-targets.js';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import {
		ACTIVITY_LABELS,
		bodySizeLabel,
		formatSignedKcal,
		macrosLabel,
		weightChangeLabel
	} from '#lib/features/food-diary/goal/labels.js';
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import GoalKcal from './components/goal-kcal.svelte';
	import { GOAL_PARTS, type GoalPart } from './components/goal-parts.js';
	import MacroSplit from '#lib/components/goal/macro-split.svelte';
	import PartIcon from './components/part-icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const goal = $derived(data.goal);
	const stats = $derived(goalStats(goal));
	const kcal = $derived(stats?.calorieGoal ?? null);

	/** Each part's setting, and what it adds to the goal. */
	const parts = $derived<{ part: GoalPart; detail: string; value?: string }[]>([
		{
			part: 'body',
			detail: goal.body
				? `${bodySizeLabel(goal.body)}\n${formatNumber(goal.body.age)} ${m['foodDiary.metrics.yearsUnit']()}`
				: GOAL_PARTS.body.description(),
			value: stats ? `${formatNumber(stats.bmr)}${m['foodDiary.kcalUnit']()}` : undefined
		},
		{
			part: 'activity',
			detail: ACTIVITY_LABELS[goal.activity.adjustmentType](),
			value:
				goal.activity.adjustmentType === 'Dynamic'
					? m['foodDiary.goal.plusSteps']()
					: formatSignedKcal(goal.activity.staticCalories ?? 0)
		},
		{
			part: 'weight-change',
			detail: weightChangeLabel(goal.weightChange.weeklyCaloricChange),
			value: formatSignedKcal(goal.weightChange.weeklyCaloricChange / 7)
		},
		{ part: 'macros', detail: macrosLabel(goal.macros) }
	]);
</script>

<Card.Root class="gap-3 py-4">
	<Card.Header>
		<Card.Description>{m['foodDiary.goal.heading']()}</Card.Description>
		<Card.Title class={kcal === null ? '' : 'text-3xl'}><GoalKcal {goal} /></Card.Title>
	</Card.Header>
	{#if kcal !== null}
		<Card.Content>
			<MacroSplit {kcal} macros={macroGramTargets(goal.macros, kcal)} />
		</Card.Content>
	{/if}
</Card.Root>

{#each parts as { part, detail, value } (part)}
	<Item.Root
		variant="outline"
		class={[
			'flex-nowrap gap-3 rounded-xl bg-card px-3',
			isRecentChange(part) && 'animate-highlight'
		]}
	>
		{#snippet child({ props })}
			<a href={resolve(`food-diary/goal/${part}`)} {...props} {@attach revealIfRecent(part)}>
				<PartIcon {part} />
				<Item.Content class="min-w-0">
					<Item.Title>{GOAL_PARTS[part].title()}</Item.Title>
					<Item.Description class="text-xs whitespace-pre-line tabular-nums"
						>{detail}</Item.Description
					>
				</Item.Content>
				<Item.Actions class="shrink-0 tabular-nums">
					{value}
				</Item.Actions>
			</a>
		{/snippet}
	</Item.Root>
{/each}

<Button variant="outline" class="mt-auto w-full" href={resolve('food-diary')}>
	{m['foodDiary.backToDiary']()}
</Button>
