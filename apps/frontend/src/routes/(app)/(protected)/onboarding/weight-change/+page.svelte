<script lang="ts">
	import PaceAdvice from '#lib/components/goal/pace-advice.svelte';
	import WeightChangeStepper from '#lib/components/goal/weight-change-stepper.svelte';
	import RadioTile from '#lib/components/radio-tile.svelte';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { advisedKgPerWeek } from '#lib/domain/nutrition/pace-advice.js';
	import { KG_PER_LB } from '#lib/domain/nutrition/units.js';
	import { kcalToKg, kgToKcal } from '#lib/domain/nutrition/weight-change.js';
	import { goalPaceAdvice } from '#lib/features/food-diary/goal/pace.js';
	import { m } from '#lib/paraglide/messages.js';
	import EqualIcon from '@lucide/svelte/icons/equal';
	import TrendingDownIcon from '@lucide/svelte/icons/trending-down';
	import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
	import { getOnboarding } from '../components/onboarding.svelte.js';
	import StepForm from '../components/step-form.svelte';
	import WeightGraph from '../components/weight-graph.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const onboarding = getOnboarding();
	const { bodyweight, bodyweightUnit } = $derived(onboarding.draft.body);
	const weightChange = $derived(onboarding.draft.weightChange);
	const kg = $derived(kcalToKg(weightChange.weeklyCaloricChange));

	/** Each direction, and the gentle pace it starts at. */
	const DIRECTIONS = [
		{ value: 'loss', label: m['onboarding.lose'], icon: TrendingDownIcon, firstKg: -0.3 },
		{ value: 'none', label: m['onboarding.stay'], icon: EqualIcon, firstKg: 0 },
		{ value: 'gain', label: m['onboarding.gain'], icon: TrendingUpIcon, firstKg: 0.3 }
	] as const;
	const direction = $derived.by(() => {
		if (kg === 0) return 'none';
		return kg < 0 ? 'loss' : 'gain';
	});

	function choose(value: string) {
		const chosen = DIRECTIONS.find((direction) => direction.value === value);
		if (chosen && value !== direction) weightChange.weeklyCaloricChange = kgToKcal(chosen.firstKg);
	}

	/** From kg to the unit the user weighs in. */
	const inUnit = $derived((kg: number) => (bodyweightUnit === 'lb' ? kg / KG_PER_LB : kg));
	const advisedKg = $derived.by(() => {
		if (direction === 'none') return 0;
		const pace = advisedKgPerWeek({ bodyweight, bodyweightUnit }, direction);
		return direction === 'loss' ? -pace : pace;
	});
</script>

<StepForm
	title={m['foodDiary.goal.weightChange']()}
	description={m['onboarding.weightChangeDescription']()}
	layout="beside"
	onSubmit={(options) =>
		onboarding.finishStep({ weightChange: $state.snapshot(weightChange) }, options)
	}
>
	<RadioGroup.Root
		bind:value={() => direction, choose}
		class="grid grid-cols-3 gap-2"
		aria-label={m['foodDiary.goal.weightChange']()}
	>
		{#each DIRECTIONS as { value, label, icon: Icon } (value)}
			<RadioTile {value} label={label()}>
				{#snippet icon()}<Icon class="size-4" />{/snippet}
			</RadioTile>
		{/each}
	</RadioGroup.Root>
	<WeightGraph
		{bodyweight}
		unit={bodyweightUnit}
		perWeek={inUnit(kg)}
		advised={inUnit(advisedKg)}
		flagged={goalPaceAdvice(onboarding.goal) !== null}
	/>
	<WeightChangeStepper
		bind:weeklyKcal={weightChange.weeklyCaloricChange}
		savedKcal={data.goal.weightChange.weeklyCaloricChange}
	/>
	<PaceAdvice goal={onboarding.goal} />
</StepForm>
