<script lang="ts">
	import type { Row } from '@myfit/shared/client';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DragDropProvider, DragOverlay } from '@dnd-kit/svelte';
	import { move } from '@dnd-kit/helpers';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import UtensilsIcon from '@lucide/svelte/icons/utensils';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { mealsFormSchema, type MealsFormSchema } from '#lib/features/food-diary/meals/schema.js';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import FormHeader from '#lib/components/form-header.svelte';
	import MealSortableItem from './meal-sortable-item.svelte';
	import MealItem from './meal-item.svelte';

	type Props = {
		initialData: Row<'Meal'>[];
		onSubmit: (data: MealsFormSchema) => Promise<unknown>;
		submit: Snippet<[{ form: SuperForm<MealsFormSchema> }]>;
	};

	let { initialData, onSubmit, submit }: Props = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults(
			{ meals: initialData.map((meal) => ({ id: meal.id, name: meal.name })) },
			zod4(mealsFormSchema)
		),
		{
			SPA: true,
			dataType: 'json',
			validators: zod4Client(mealsFormSchema),
			resetForm: false,
			onUpdate: async ({ form }) => {
				if (!form.valid) return;
				await onSubmit(form.data);
			}
		}
	);

	const { form: formData, enhance, reset, errors } = form;

	let sortableMeals = $derived($formData.meals.slice());

	function onDragStart() {
		errors.set({} as typeof $errors);
	}

	function onDragOver(event: Parameters<typeof move>[1]) {
		sortableMeals = move(sortableMeals, event);
	}

	function onDragEnd(event: { canceled: boolean }) {
		if (event.canceled) return;
		reset({ data: { meals: sortableMeals }, keepMessage: true });
	}

	function addMeal() {
		$formData.meals = [...$formData.meals, { id: crypto.randomUUID(), name: '' }];
	}

	function deleteMeal(index: number) {
		$formData.meals = $formData.meals.filter((_, i) => i !== index);
	}
</script>

<form use:enhance class="flex grow flex-col gap-6">
	<DragDropProvider {onDragStart} {onDragOver} {onDragEnd}>
		<FormHeader
			title={m['foodDiary.mealsTitle']()}
			description={m['foodDiary.mealsDescription']()}
		/>
		{#if sortableMeals.length === 0}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon">
						<UtensilsIcon />
					</Empty.Media>
					<Empty.Title>{m['foodDiary.noMeals']()}</Empty.Title>
					<Empty.Description>{m['foodDiary.noMealsDescription']()}</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button type="button" onclick={addMeal}>
						<PlusIcon />
						{m['foodDiary.addMeal']()}
					</Button>
				</Empty.Content>
			</Empty.Root>
		{:else}
			<div class="flex flex-col gap-2">
				{#each sortableMeals as meal, index (meal.id)}
					<MealSortableItem {form} id={meal.id} {index} onDelete={() => deleteMeal(index)} />
				{/each}
				<Button type="button" class="mt-2 w-full" variant="secondary" onclick={addMeal}>
					{m['foodDiary.addAnotherMeal']()}
					<PlusIcon />
				</Button>
			</div>
		{/if}

		<DragOverlay>
			{#snippet children(source)}
				{@const draggedMeal = sortableMeals.find((meal) => meal.id === source.id)}
				{#if draggedMeal}
					<MealItem class="shadow-lg ring-2 ring-primary/50" name={draggedMeal.name} />
				{/if}
			{/snippet}
		</DragOverlay>

		{@render submit({ form })}
	</DragDropProvider>
</form>
