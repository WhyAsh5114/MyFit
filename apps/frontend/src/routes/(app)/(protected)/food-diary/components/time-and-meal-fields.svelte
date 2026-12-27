<script lang="ts">
	import ClockIcon from '@lucide/svelte/icons/clock';
	import GroupIcon from '@lucide/svelte/icons/group';
	import type { Row } from '@myfit/shared/client';
	import type { FieldProps } from 'formsnap';
	import { dateProxy } from 'sveltekit-superforms';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** Any form with these two fields; formsnap's type, as `SuperForm` only accepts an exact match. */
		form: FieldProps<{ eatenAt: Date; mealId?: string | null }, 'eatenAt'>['form'];
		meals: Row<'Meal'>[];
	};
	let { form, meals }: Props = $props();

	// svelte-ignore state_referenced_locally
	const { form: formData } = form;
	const eatenAt = dateProxy(formData, 'eatenAt', { format: 'datetime-local' });
</script>

<!-- When a food or recipe was eaten, and in which meal. Without meals there is nothing to pick. -->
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
{#if meals.length > 0}
	<Form.Field {form} name="mealId" class="col-span-full">
		<Form.Control>
			{#snippet children({ props })}
				<Form.Label>
					<GroupIcon class="size-4" />
					{m['foodDiary.entryMeal']()}
				</Form.Label>
				<Select.Root
					type="single"
					name={props.name}
					value={$formData.mealId ?? undefined}
					onValueChange={(value) => ($formData.mealId = value === '' ? null : value)}
					allowDeselect
				>
					<Select.Trigger {...props} class="w-full">
						{meals.find((meal) => meal.id === $formData.mealId)?.name ??
							m['foodDiary.noMealFilter']()}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each meals as meal (meal.id)}
								<Select.Item value={meal.id} label={meal.name}>{meal.name}</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			{/snippet}
		</Form.Control>
		<Form.FieldErrors />
	</Form.Field>
{/if}
