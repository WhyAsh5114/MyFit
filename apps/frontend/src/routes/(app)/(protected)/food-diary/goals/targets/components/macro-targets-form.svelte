<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import Switch from '#lib/components/ui/switch/switch.svelte';
	import {
		macroTargetsSchema,
		type MacroTargetsSchema
	} from '#lib/features/food-diary/macro-targets/schema.js';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import { nutrientLabel, REQUIRED_NUTRIENTS } from '#lib/features/food-diary/_common/nutrients.js';
	import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import {
		kcalToKg,
		kgToKcal,
		nextWeightChange,
		weightChangeStops
	} from '#lib/domain/nutrition/weight-change.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { MinusIcon, PlusIcon } from '@lucide/svelte';
	import type { Row } from '@myfit/shared/client';
	import type { Snippet } from 'svelte';

	type Props = {
		initialData: Partial<MacroTargetsSchema> | null;
		macroMetrics?: Row<'MacroMetrics'> | null;
		activityPreferences?: Row<'ActivityPreferences'> | null;
		formId: string;
		onSubmit: (data: MacroTargetsSchema) => Promise<unknown>;
		submit: Snippet<[{ form: SuperForm<MacroTargetsSchema> }]>;
	};
	let {
		initialData,
		macroMetrics = null,
		activityPreferences = null,
		formId,
		onSubmit,
		submit
	}: Props = $props();

	// Each macro target's form field, beside the nutrient that gives its icon and name.
	const macroFields = [
		{ key: 'proteinsG_100g', formField: 'proteinG' },
		{ key: 'carbohydratesG_100g', formField: 'carbsG' },
		{ key: 'fatG_100g', formField: 'fatG' }
	] as const;

	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults(
			initialData ? macroTargetsSchema.parse(initialData) : undefined,
			zod4(macroTargetsSchema)
		),
		{
			SPA: true,
			validators: zod4Client(macroTargetsSchema),
			resetForm: false,
			onUpdate: async ({ form }) => {
				if (!form.valid) return;
				await onSubmit(form.data);
			}
		}
	);

	const { form: formData, errors, enhance } = form;

	// svelte-ignore state_referenced_locally
	const stops = weightChangeStops(kcalToKg(initialData?.weeklyCaloricChange ?? 0));
	const weightChangeKg = $derived(kcalToKg($formData.weeklyCaloricChange));
	const lowerKg = $derived(nextWeightChange(weightChangeKg, 'down'));
	const higherKg = $derived(nextWeightChange(weightChangeKg, 'up'));

	function setWeightChange(kg: number | null) {
		if (kg !== null) $formData.weeklyCaloricChange = kgToKcal(kg);
	}

	let staticActivity = $derived.by(() => {
		if (activityPreferences?.adjustmentType !== 'Static' || !activityPreferences.staticCalories) {
			return null;
		}
		return activityPreferences.staticCalories;
	});

	let previewStats = $derived.by(() => {
		if (!macroMetrics) return null;
		return calculateDailyNutritionStats({
			metrics: macroMetrics,
			weeklyCaloricChange: $formData.weeklyCaloricChange,
			activityEntries: staticActivity ? [{ calories: staticActivity }] : []
		});
	});
</script>

<form use:enhance id={formId} class="contents">
	<Card.Root>
		<Card.Header>
			<Card.Title>{m['foodDiary.targetsTitle']()}</Card.Title>
			<Card.Description>{m['foodDiary.targetsDescription']()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-2">
			<Form.Field {form} name="weeklyCaloricChange" class="flex flex-col items-start">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m['foodDiary.targets.weightChangePerWeek']()}</Form.Label>
						<div class="grid w-full gap-2 rounded-lg border bg-muted/50 p-4">
							<div class="flex items-center justify-between gap-2">
								<Button
									type="button"
									variant="outline"
									size="icon"
									class="size-11"
									aria-label={m['foodDiary.targets.weightChangeDown']()}
									disabled={lowerKg === null}
									onclick={() => setWeightChange(lowerKg)}
								>
									<MinusIcon />
								</Button>
								<p class="text-center" aria-live="polite">
									<span class="text-2xl font-semibold tabular-nums">
										{formatNumber(weightChangeKg, 2)}&nbsp;kg
									</span>
									<br />
									<span class="text-sm whitespace-pre-line text-muted-foreground tabular-nums">
										{m['foodDiary.targets.weeklyBalance']({
											kcal: formatNumber($formData.weeklyCaloricChange)
										})}
									</span>
								</p>
								<Button
									type="button"
									variant="outline"
									size="icon"
									class="size-11"
									aria-label={m['foodDiary.targets.weightChangeUp']()}
									disabled={higherKg === null}
									onclick={() => setWeightChange(higherKg)}
								>
									<PlusIcon />
								</Button>
							</div>
							<Slider
								{...props}
								class="h-11"
								type="single"
								aria-label={m['foodDiary.targets.weightChangePerWeek']()}
								min={stops[0]}
								max={stops.at(-1)}
								step={stops}
								value={weightChangeKg}
								onValueChange={setWeightChange}
							/>
						</div>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="quantifier">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m['foodDiary.targets.macroTargets']()}</Form.Label>
						<Select.Root type="single" bind:value={$formData.quantifier} {...props}>
							<Select.Trigger class="w-full">
								{$formData.quantifier === 'Absolute'
									? m['foodDiary.targets.absolute']()
									: m['foodDiary.targets.percentage']()}
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="Percentage">{m['foodDiary.targets.percentage']()}</Select.Item>
								<Select.Item value="Absolute">{m['foodDiary.targets.absolute']()}</Select.Item>
							</Select.Content>
						</Select.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<div class="grid place-items-center">
				{#each macroFields as { key, formField } (key)}
					<Form.Field {form} name={formField}>
						<Form.Control>
							{#snippet children({ props })}
								{@const nutrient = REQUIRED_NUTRIENTS.find((n) => n.key === key)}
								{#if nutrient}
									<ButtonGroup.Root>
										<InputGroup.Root class="w-fit">
											<InputGroup.Addon class="w-26 justify-start">
												<nutrient.icon />
												{nutrientLabel(nutrient.key)}
											</InputGroup.Addon>
											<InputGroup.Input
												type="number"
												inputmode="decimal"
												class="border-l"
												min={0}
												step={0.1}
												{...props}
												bind:value={$formData[formField]}
											/>
											<InputGroup.Addon align="inline-end">
												<InputGroup.Text>
													{$formData.quantifier === 'Percentage' ? '%' : 'g'}
												</InputGroup.Text>
											</InputGroup.Addon>
										</InputGroup.Root>
										<ButtonGroup.Text>
											<Switch
												checked={$formData[formField] !== null}
												onCheckedChange={(checked) => {
													if (checked) $formData[formField] = 0;
													else $formData[formField] = null;
												}}
											/>
										</ButtonGroup.Text>
									</ButtonGroup.Root>
								{/if}
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>
				{/each}
			</div>
			<!-- The macros are wrong together, so the error belongs to the form and not to one field. -->
			{#if $errors._errors}
				<p class="text-center text-sm font-medium text-destructive" role="alert">
					{$errors._errors[0]}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>

	{#if previewStats}
		<Card.Root>
			<Card.Header>
				<Card.Description>
					{staticActivity
						? m['foodDiary.targets.calorieGoal']()
						: m['foodDiary.targets.baseCalorieGoal']()}
				</Card.Description>
				<Card.Title class="text-2xl">
					{formatNumber(previewStats.calorieGoal)}{m['foodDiary.kcalUnit']()}
				</Card.Title>
				<Card.Description class="text-xs">
					{m['foodDiary.targets.tefAddedWhenLogged']()}
				</Card.Description>
			</Card.Header>
		</Card.Root>
	{/if}

	{@render submit({ form })}
</form>
