<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import {
		ChevronDownIcon,
		ClockIcon,
		FolderPenIcon,
		GroupIcon,
		HexagonIcon,
		WeightTildeIcon
	} from '@lucide/svelte';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { superForm, defaults, dateProxy, type SuperForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import {
		foodEntryFormSchema,
		type FoodEntryFormSchema
	} from '#lib/features/food-diary/food-entry/model/schema.js';
	import ModifyNutritionalInfoSheet from './modify-nutritional-info-sheet.svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import type { Snippet } from 'svelte';
	import { round } from '#lib/format.js';
	import { isEmptyNumber } from '#lib/features/food-diary/_common/empty-number.js';
	import { cn } from '#lib/utils.js';
	import type { Row } from '@myfit/shared/client';

	type Props = {
		initialData?: FoodEntryFormSchema;
		/** When `initialData` is absent: the time a new entry starts at. */
		defaultEatenAt?: Date;
		/** When `initialData` is absent: the meal a new entry starts in. */
		defaultMealId?: string | null;
		formId: string;
		onSubmit: (data: FoodEntryFormSchema) => Promise<void>;
		submit: Snippet<[{ form: SuperForm<FoodEntryFormSchema> }]>;
		allowProductEdit: boolean;
		meals: Row<'Meal'>[];
	};
	let {
		initialData,
		defaultEatenAt,
		defaultMealId,
		onSubmit,
		submit,
		allowProductEdit,
		formId,
		meals
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults(
			initialData
				? foodEntryFormSchema.parse(initialData)
				: { eatenAt: defaultEatenAt, mealId: defaultMealId },
			zod4(foodEntryFormSchema)
		),
		{
			SPA: true,
			validators: zod4Client(foodEntryFormSchema),
			onUpdate: async ({ form }) => {
				if (!form.valid) return toast.error(m['errors.formInvalid']());
				await onSubmit(form.data);
			}
		}
	);

	const eatenAt = dateProxy(form, 'eatenAt', {
		format: 'datetime-local'
	});

	const { form: formData, enhance } = form;

	const unitLabel = (unit: 'g' | 'serving') =>
		unit === 'g' ? m['foodDiary.unitGrams']() : m['foodDiary.unitServing']();

	let hasServingData = $derived(
		!!$formData.servingSize && !!$formData.servingQuantity && $formData.servingQuantity > 0
	);

	let displayQuantityG = $derived.by(() => {
		if (isEmptyNumber($formData.quantityG)) return '';
		if ($formData.preferredUnit === 'g') return round($formData.quantityG);
		if ($formData.servingQuantity) return round($formData.quantityG / $formData.servingQuantity);
		return round($formData.quantityG);
	});

	function handleQuantityGChange(e: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		const value = e.currentTarget.valueAsNumber;
		if (!Number.isFinite(value)) return;

		if (value <= 0) {
			$formData.quantityG = 0;
			return;
		}

		if ($formData.preferredUnit === 'g') {
			$formData.quantityG = value;
		} else if ($formData.servingQuantity) {
			$formData.quantityG = value * $formData.servingQuantity;
		}
	}
</script>

<form use:enhance id={formId} class="contents">
	<Card.Root>
		<Card.Header>
			<Card.Title>{$formData.productName || m['foodDiary.noName']()}</Card.Title>
			<Card.Description>{$formData.brands ?? m['foodDiary.noBrand']()}</Card.Description>
			<Card.Action>
				<ModifyNutritionalInfoSheet {form} />
			</Card.Action>
		</Card.Header>
		<FoodCard food={$formData} quantityG={$formData.quantityG} />
		<Card.Content class="grid grid-cols-2 gap-2">
			{#if allowProductEdit}
				<Form.Field {form} name="productName">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>
								<FolderPenIcon class="size-4" />
								{m['foodDiary.entryProductName']()}
							</Form.Label>
							<InputGroup.Root>
								<InputGroup.Input {...props} type="text" bind:value={$formData.productName} />
							</InputGroup.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
				<Form.Field {form} name="brands">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>
								<HexagonIcon class="size-4" />
								{m['foodDiary.entryBrands']()}
							</Form.Label>
							<InputGroup.Root>
								<InputGroup.Input {...props} type="text" bind:value={$formData.brands} />
							</InputGroup.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			{/if}
			<Form.Field {form} name="quantityG" class="col-span-full">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<WeightTildeIcon class="size-4" />
							{m['foodDiary.entryQuantity']()}
						</Form.Label>
						<InputGroup.Root>
							<InputGroup.Input
								{...props}
								type="number"
								inputmode="decimal"
								step={0.01}
								value={displayQuantityG}
								oninput={handleQuantityGChange}
							/>
							<InputGroup.Addon align="inline-end">
								{#if hasServingData}
									<!-- Like the unit pickers in the metrics form. -->
									<DropdownMenu.Root>
										<DropdownMenu.Trigger>
											{#snippet child({ props })}
												<InputGroup.Button
													{...props}
													variant="ghost"
													aria-label={m['foodDiary.metrics.unit']()}
												>
													{unitLabel($formData.preferredUnit)}
													<ChevronDownIcon />
												</InputGroup.Button>
											{/snippet}
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="end">
											<DropdownMenu.Item onclick={() => ($formData.preferredUnit = 'g')}>
												{unitLabel('g')}
											</DropdownMenu.Item>
											<DropdownMenu.Item onclick={() => ($formData.preferredUnit = 'serving')}>
												{unitLabel('serving')}
											</DropdownMenu.Item>
										</DropdownMenu.Content>
									</DropdownMenu.Root>
								{:else}
									{unitLabel('g')}
								{/if}
							</InputGroup.Addon>
						</InputGroup.Root>
					{/snippet}
				</Form.Control>
				{#if hasServingData && $formData.servingQuantity}
					<Form.Description>
						{#if $formData.preferredUnit === 'g'}
							{@const servings = round($formData.quantityG / $formData.servingQuantity)}
							{servings === 1
								? m['foodDiary.aboutOneServing']()
								: m['foodDiary.aboutServings']({ count: servings })}
							<br />
						{/if}
						<p class={cn({ 'text-xs': $formData.preferredUnit === 'g' })}>
							{m['foodDiary.oneServing']({ size: $formData.servingSize ?? '' })}
						</p>
					</Form.Description>
				{/if}
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="eatenAt" class="col-span-full">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<ClockIcon class="size-4" />
							{m['foodDiary.entryEatenAt']()}
						</Form.Label>
						<Input {...props} type="datetime-local" bind:value={$eatenAt} />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="mealId" class="col-span-full">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<GroupIcon class="size-4" />
							{m['foodDiary.entryMeal']()}
						</Form.Label>
						<Select.Root
							type="single"
							value={$formData.mealId ?? undefined}
							onValueChange={(value) => ($formData.mealId = value === '' ? null : value)}
							allowDeselect
							{...props}
						>
							<Select.Trigger class="w-full">
								{meals.find((meal) => meal.id === $formData.mealId)?.name ??
									m['foodDiary.noMealFilter']()}
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each meals as meal (meal.id)}
										<Select.Item value={meal.id} label={meal.name}>
											{meal.name}
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		</Card.Content>
	</Card.Root>

	{@render submit({ form })}
</form>
