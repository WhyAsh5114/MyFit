<script lang="ts">
	import * as Form from '#lib/components/ui/form/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { ComponentProps } from 'svelte';
	import { MinusIcon, PlusIcon } from '@lucide/svelte';
	import { calculateActivityCalories } from '#lib/domain/nutrition/activity-calories.js';
	import { formatNumber } from '#lib/format.js';
	import { ACTIVITY_LABELS } from '#lib/features/food-diary/goal/labels.js';
	import { m } from '#lib/paraglide/messages.js';
	import HealthAccess from './components/health-access.svelte';
	import { defaults, setError, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { activitySchema } from '#lib/features/food-diary/goal/schema.js';
	import PartForm from '../components/part-form.svelte';
	import { useSavePart } from '../components/use-save-part.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** Whether the phone's Health data can be read. Unknown until that option is chosen. */
	let healthStatus = $state<ComponentProps<typeof HealthAccess>['status']>();

	const savePart = useSavePart('activity');
	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(data.goal.activity, zod4(activitySchema)), {
		SPA: true,
		validators: zod4Client(activitySchema),
		resetForm: false,
		onUpdate: async ({ form }) => {
			// Steps already chosen on another device stay; choosing them here needs Health on this one.
			if (
				form.valid &&
				form.data.adjustmentType === 'Dynamic' &&
				data.goal.activity.adjustmentType !== 'Dynamic' &&
				healthStatus !== 'granted'
			) {
				setError(form, 'adjustmentType', m['foodDiary.activityGoal.healthNeeded']());
			}
			if (form.valid) await savePart.save(data.ownerId, { activity: form.data });
		}
	});
	const { form: formData, errors, enhance } = form;

	/** How far − and + move the fixed amount. */
	const KCAL_STEP = 50;
	/** Where the fixed amount starts when it was never set. */
	const FIRST_KCAL = 200;

	const options = [
		{ type: 'Manual', description: m['foodDiary.activityGoal.manualDescription'] },
		{ type: 'Static', description: m['foodDiary.activityGoal.staticDescription'] },
		{ type: 'Dynamic', description: m['foodDiary.activityGoal.dynamicDescription'] }
	] as const;

	const EXAMPLE_STEPS = 10_000;
	/** What the example steps add for this body, to the nearest 10. Null until the body is filled in. */
	const exampleKcal = $derived(
		data.goal.body &&
			Math.round(calculateActivityCalories({ ...data.goal.body, stepCount: EXAMPLE_STEPS }) / 10) *
				10
	);

	const kcal = $derived($formData.staticCalories ?? 0);

	function choose(type: string) {
		const option = options.find((option) => option.type === type);
		if (!option) return;
		$formData.adjustmentType = option.type;
		if (option.type === 'Static') $formData.staticCalories ??= FIRST_KCAL;
	}

	/** To the next multiple of the step, so 437 goes to 450 and then 500. */
	function nudge(direction: 1 | -1) {
		const steps = kcal / KCAL_STEP;
		const next = direction === 1 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
		$formData.staticCalories = Math.max(KCAL_STEP, next * KCAL_STEP);
	}
</script>

<PartForm
	part="activity"
	{enhance}
	goal={{ ...data.goal, activity: $formData }}
	isSaving={savePart.isPending}
>
	<RadioGroup.Root
		bind:value={() => $formData.adjustmentType, choose}
		class="gap-2"
		aria-label={m['foodDiary.activityTitle']()}
	>
		{#each options as option (option.type)}
			<!-- The chosen option opens to hold its own settings. -->
			<div
				class="rounded-lg border bg-card has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5"
			>
				<Label for="activity-{option.type}" class="flex min-h-11 items-start gap-3 p-3">
					<RadioGroup.Item value={option.type} id="activity-{option.type}" class="mt-0.5" />
					<span class="flex flex-col gap-1">
						{ACTIVITY_LABELS[option.type]()}
						<span class="text-xs font-normal text-muted-foreground">{option.description()}</span>
					</span>
				</Label>
				{#if option.type === 'Static' && $formData.adjustmentType === 'Static'}
					<Form.Field {form} name="staticCalories" class="px-3 pb-3">
						<Form.Control>
							{#snippet children({ props })}
								<InputGroup.Root>
									<InputGroup.Addon>
										<InputGroup.Button
											type="button"
											size="icon-sm"
											aria-label={m['foodDiary.activityGoal.less']({ kcal: KCAL_STEP })}
											disabled={kcal <= KCAL_STEP}
											onclick={() => nudge(-1)}
										>
											<MinusIcon />
										</InputGroup.Button>
									</InputGroup.Addon>
									<!-- − and + step the amount, so the browser's own spinner is hidden. -->
									<InputGroup.Input
										{...props}
										type="number"
										inputmode="numeric"
										aria-label={m['foodDiary.activityGoal.staticUnit']()}
										class="[appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
										bind:value={$formData.staticCalories}
									/>
									<InputGroup.Addon align="inline-end">
										<InputGroup.Button
											type="button"
											size="icon-sm"
											aria-label={m['foodDiary.activityGoal.more']({ kcal: KCAL_STEP })}
											onclick={() => nudge(1)}
										>
											<PlusIcon />
										</InputGroup.Button>
									</InputGroup.Addon>
								</InputGroup.Root>
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
						<Form.Description class="text-xs">
							{m['foodDiary.activityGoal.staticNote']()}
						</Form.Description>
					</Form.Field>
				{:else if option.type === 'Dynamic' && $formData.adjustmentType === 'Dynamic'}
					<div class="flex flex-col gap-2 px-3 pb-3">
						<p class="mb-0! text-xs text-muted-foreground">
							{exampleKcal === null
								? m['foodDiary.activityGoal.dynamicNote']()
								: m['foodDiary.activityGoal.dynamicExample']({
										steps: formatNumber(EXAMPLE_STEPS),
										kcal: formatNumber(exampleKcal)
									})}
						</p>
						<HealthAccess bind:status={healthStatus} />
						{#if $errors.adjustmentType}
							<p class="text-sm font-medium text-destructive" role="alert">
								{$errors.adjustmentType[0]}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</RadioGroup.Root>
</PartForm>
