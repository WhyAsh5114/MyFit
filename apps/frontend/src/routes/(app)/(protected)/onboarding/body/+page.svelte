<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { CM_PER_IN, heightInCm, KG_PER_LB } from '#lib/domain/nutrition/units.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { MinusIcon, PersonStandingIcon, PlusIcon } from '@lucide/svelte';
	import { onMount, tick } from 'svelte';
	import { getOnboarding, type Measure } from '../components/onboarding.svelte.js';
	import Ruler from '../components/ruler.svelte';
	import StepForm from '../components/step-form.svelte';

	const onboarding = getOnboarding();
	const body = $derived(onboarding.draft.body);
	const measured = $derived(onboarding.draft.measured);

	const MEASURES = ['bodyweight', 'height', 'age'] as const;
	const LABELS = {
		bodyweight: m['onboarding.weight'],
		height: m['foodDiary.metrics.height'],
		age: m['foodDiary.metrics.age']
	};
	/** Each unit's ruler, and how much one tap of − or + moves it. */
	const RULERS = {
		kg: { min: 30, max: 250, step: 0.5, major: 5 },
		lb: { min: 66, max: 550, step: 1, major: 10 },
		cm: { min: 120, max: 220, step: 1, major: 10 },
		in: { min: 47, max: 87, step: 0.5, major: 5 },
		years: { min: 10, max: 100, step: 1, major: 10 }
	};

	let active = $state<Measure>('bodyweight');
	let ruler = $state<HTMLElement | null>(null);

	const unitKeys = $derived({
		bodyweight: body.bodyweightUnit,
		height: body.heightUnit,
		age: 'years'
	} as const);
	const scale = $derived(RULERS[unitKeys[active]]);
	const unitOf = (measure: Measure) =>
		measure === 'age' ? m['foodDiary.metrics.yearsUnit']() : unitKeys[measure];

	/** The figure's size for this height, from small to tall. */
	const figureScale = $derived(
		Math.max(0.68, Math.min(1.08, 0.72 + ((heightInCm(body) - 130) / 90) * 0.36))
	);

	onMount(() => {
		// A link straight here skips the step that asks for the gender.
		if (onboarding.draft.gender === null) void goto(resolve('onboarding'), { replace: true });
	});

	function set(value: number) {
		if (Number.isNaN(value)) return;
		body[active] = Number(Math.max(scale.min, Math.min(scale.max, value)).toFixed(2));
	}

	async function open(measure: Measure) {
		confirm();
		active = measure;
		// The tile that was tapped becomes an input. Focus the ruler, which opens no keyboard.
		await tick();
		ruler?.focus({ preventScroll: true });
	}

	/** Counts the measure on screen as set: its value was in view. */
	function confirm() {
		if (!measured.includes(active)) measured.push(active);
	}

	/** Keeps the size the same in the new unit, to the ruler's nearest tick. */
	function changeUnit(unit: string) {
		const convert = (value: number, factor: number, step: number) =>
			Number((Math.round((value * factor) / step) * step).toFixed(2));
		if (unit === 'kg' || unit === 'lb') {
			if (unit === body.bodyweightUnit) return;
			const factor = unit === 'kg' ? KG_PER_LB : 1 / KG_PER_LB;
			body.bodyweight = convert(body.bodyweight, factor, RULERS[unit].step);
			body.bodyweightUnit = unit;
		} else if (unit === 'cm' || unit === 'in') {
			if (unit === body.heightUnit) return;
			const factor = unit === 'cm' ? CM_PER_IN : 1 / CM_PER_IN;
			body.height = convert(body.height, factor, RULERS[unit].step);
			body.heightUnit = unit;
		}
	}

	function onSubmit({ skip }: { skip: boolean }) {
		// Set up later leaves the goal for another day.
		if (skip) return onboarding.finishStep(null, { skip });
		confirm();
		const next = MEASURES.find((measure) => !measured.includes(measure));
		if (next) return open(next);
		return onboarding.finishStep(onboarding.goal.body && { body: onboarding.goal.body });
	}
</script>

{#snippet nudge(direction: 1 | -1)}
	<Button
		type="button"
		variant="outline"
		size="icon"
		class="size-11"
		aria-label={(direction === 1 ? m['onboarding.more'] : m['onboarding.less'])({
			amount: `${formatNumber(scale.step, 1)} ${unitOf(active)}`
		})}
		disabled={direction === 1 ? body[active] >= scale.max : body[active] <= scale.min}
		onclick={() => set(body[active] + direction * scale.step)}
	>
		{#if direction === 1}<PlusIcon />{:else}<MinusIcon />{/if}
	</Button>
{/snippet}

<StepForm
	title={m['onboarding.bodyTitle']()}
	description={m['onboarding.bodyDescription']()}
	{onSubmit}
>
	{#snippet graphic()}
		<div class="ml-44 flex h-full items-end justify-center border-b-2" aria-hidden="true">
			<PersonStandingIcon
				strokeWidth={1.1}
				class="-mb-3.25 size-38 origin-[50%_91.7%] text-primary transition-transform duration-150 ease-out"
				style="transform: scale({figureScale})"
			/>
		</div>
	{/snippet}

	<div class="grid grid-cols-3 gap-2">
		{#each MEASURES as measure (measure)}
			{@const value = body[measure]}
			{#if measure === active}
				<!-- The value of the open measure can be typed: tap it again. -->
				<label
					class="flex min-h-17 flex-col items-center justify-center rounded-lg border border-primary bg-primary/10 px-1"
				>
					<span class="label-mono">{LABELS[measure]()}</span>
					<input
						class="w-full bg-transparent text-center text-xl font-semibold tabular-nums outline-none"
						inputmode={measure === 'age' ? 'numeric' : 'decimal'}
						autocomplete="off"
						value={formatNumber(value, 2)}
						onfocus={(event) => event.currentTarget.select()}
						onchange={(event) => {
							set(Number.parseFloat(event.currentTarget.value.replace(',', '.')));
							event.currentTarget.value = formatNumber(body[measure], 2);
						}}
						onkeydown={(event) => {
							if (event.key !== 'Enter') return;
							event.preventDefault();
							event.currentTarget.blur();
						}}
					/>
					<span class="text-xs text-muted-foreground">{unitOf(measure)}</span>
				</label>
			{:else}
				<button
					type="button"
					class="flex min-h-17 flex-col items-center justify-center rounded-lg border bg-card px-1 transition-colors hover:bg-accent"
					onclick={() => open(measure)}
				>
					<span class="label-mono">{LABELS[measure]()}</span>
					<span
						class={[
							'text-xl font-semibold tabular-nums',
							!measured.includes(measure) && 'text-muted-foreground/60'
						]}>{formatNumber(value, 2)}</span
					>
					<span class="text-xs text-muted-foreground">{unitOf(measure)}</span>
				</button>
			{/if}
		{/each}
	</div>

	<div class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
		{@render nudge(-1)}
		{#key unitKeys[active]}
			<Ruler
				bind:ref={ruler}
				bind:value={() => body[active], set}
				{...scale}
				label={LABELS[active]()}
				unit={unitOf(active)}
			/>
		{/key}
		{@render nudge(1)}
	</div>

	<!-- Keeps its height for age, which has one unit, so nothing below moves. -->
	<div class="flex h-11 justify-center">
		{#if active !== 'age'}
			<ToggleGroup.Root
				type="single"
				variant="outline"
				aria-label={m['foodDiary.metrics.unit']()}
				bind:value={() => unitKeys[active], changeUnit}
			>
				{#each active === 'bodyweight' ? ['kg', 'lb'] : ['cm', 'in'] as unit (unit)}
					<ToggleGroup.Item value={unit} class="min-w-14">{unit}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
		{/if}
	</div>
</StepForm>
