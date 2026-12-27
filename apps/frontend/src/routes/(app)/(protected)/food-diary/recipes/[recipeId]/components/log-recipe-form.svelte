<script lang="ts">
	import * as Form from '#lib/components/ui/form/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SquarePenIcon from '@lucide/svelte/icons/square-pen';
	import UtensilsIcon from '@lucide/svelte/icons/utensils';
	import { defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { toast } from 'svelte-sonner';
	import type { Snippet } from 'svelte';
	import type { Row } from '@myfit/shared/client';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import TimeAndMealFields from '../../../components/time-and-meal-fields.svelte';
	import FormHeader from '#lib/components/form-header.svelte';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { foodDetail } from '#lib/components/food/food-detail.js';
	import { combinedPer100g } from '#lib/domain/nutrition/portion.js';
	import { isEmptyNumber } from '#lib/features/food-diary/_common/empty-number.js';
	import { PORTION_STEP, stepPortions } from '#lib/features/food-diary/recipe/portions.js';
	import {
		logRecipeFormSchema,
		type LogRecipeFormSchema
	} from '#lib/features/food-diary/recipe/model/schema.js';

	type Props = {
		recipe: Row<'Recipe'> & { ingredients: Row<'RecipeIngredient'>[] };
		meals: Row<'Meal'>[];
		initialData: LogRecipeFormSchema;
		formId: string;
		onSubmit: (data: LogRecipeFormSchema) => Promise<void>;
		submit: Snippet<[{ form: SuperForm<LogRecipeFormSchema> }]>;
	};
	let { recipe, meals, initialData, formId, onSubmit, submit }: Props = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(initialData, zod4(logRecipeFormSchema)), {
		SPA: true,
		validators: zod4Client(logRecipeFormSchema),
		onUpdate: async ({ form }) => {
			if (!form.valid) return toast.error(m['errors.formInvalid']());
			await onSubmit(form.data);
		}
	});
	const { form: formData, enhance } = form;

	const portions = $derived(
		isEmptyNumber($formData.portions) || $formData.portions <= 0 ? 0 : $formData.portions
	);
	const mix = $derived(combinedPer100g(recipe.ingredients));
</script>

<form use:enhance id={formId} class="flex grow flex-col gap-6">
	<FormHeader title={recipe.name}>
		{#snippet action()}
			<Button
				variant="secondary"
				size="icon"
				href={resolve(`food-diary/recipes/${recipe.id}/edit?${page.url.searchParams.toString()}`)}
				aria-label={m['foodDiary.recipes.edit']()}
			>
				<SquarePenIcon />
			</Button>
		{/snippet}
	</FormHeader>
	<FoodCard
		food={{ ...mix, productName: recipe.name, brands: null }}
		quantityG={mix.quantityG * portions}
	/>
	<div class="flex flex-col gap-2">
		<Form.Field {form} name="portions">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>
						<UtensilsIcon class="size-4" />
						{m['foodDiary.recipes.portions']()}
					</Form.Label>
					<InputGroup.Root>
						<InputGroup.Addon>
							<InputGroup.Button
								type="button"
								size="icon-sm"
								aria-label={m['foodDiary.recipes.fewerPortions']()}
								disabled={portions <= PORTION_STEP}
								onclick={() => ($formData.portions = stepPortions(portions, -1))}
							>
								<MinusIcon />
							</InputGroup.Button>
						</InputGroup.Addon>
						<!-- − and + step the portions, so the browser's own spinner is hidden. -->
						<InputGroup.Input
							{...props}
							type="number"
							inputmode="decimal"
							step={0.01}
							class="[appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
							bind:value={$formData.portions}
						/>
						<InputGroup.Addon align="inline-end">
							<InputGroup.Button
								type="button"
								size="icon-sm"
								aria-label={m['foodDiary.recipes.morePortions']()}
								onclick={() => ($formData.portions = stepPortions(portions, 1))}
							>
								<PlusIcon />
							</InputGroup.Button>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<div class="mb-2 flex flex-col rounded-lg border bg-muted/50">
			{#each recipe.ingredients as ingredient (ingredient.id)}
				<Item.Root size="sm" class="rounded-none border-0 not-last:border-b">
					<Item.Content>
						<Item.Title class="block! w-full! min-w-0 truncate">
							{ingredient.productName}
						</Item.Title>
						<Item.Description class="tabular-nums">
							{foodDetail({ ...ingredient, quantityG: ingredient.quantityG * portions })}
						</Item.Description>
					</Item.Content>
				</Item.Root>
			{/each}
		</div>

		<TimeAndMealFields {form} {meals} />
	</div>

	{@render submit({ form })}
</form>
