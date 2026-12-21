<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import Switch from '#lib/components/ui/switch/switch.svelte';
	import {
		macroTargetsSchema,
		type MacroTargetsSchema
	} from '#lib/features/food-diary/macro-targets/schema.js';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import { nutrientLabel, REQUIRED_NUTRIENTS } from '#lib/features/food-diary/_common/nutrients.js';
	import { CALORIES_PER_KILOGRAM } from '#lib/domain/nutrition/constants.js';
	import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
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

	const { form: formData, enhance } = form;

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
							<Slider
								class="col-span-full"
								type="single"
								min={-2}
								step={0.25}
								max={2}
								value={$formData.weeklyCaloricChange / CALORIES_PER_KILOGRAM}
								onValueChange={(value) =>
									($formData.weeklyCaloricChange = value * CALORIES_PER_KILOGRAM)}
								{...props}
							/>
							<p class="w-fit place-self-end text-right">
								{formatNumber($formData.weeklyCaloricChange / CALORIES_PER_KILOGRAM, 2)}&nbsp;kg
								<br />
								<span class="text-sm">
									{m['foodDiary.targets.weeklyBalance']({
										kcal: formatNumber($formData.weeklyCaloricChange)
									})}
								</span>
							</p>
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
