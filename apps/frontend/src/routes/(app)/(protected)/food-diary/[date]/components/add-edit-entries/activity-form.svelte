<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ActivityIcon, FlameIcon } from '@lucide/svelte';
	import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date';
	import type { Row } from '@myfit/shared/client';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { dayBalance } from '#lib/domain/nutrition/day-balance.js';
	import {
		activityFormSchema,
		type ActivityFormSchema
	} from '#lib/features/food-diary/activity-entry/model/schema.js';
	import { formatDate } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import DayBalanceBars from './day-balance-bars.svelte';

	type Props = {
		/** The entry being edited; absent for a new one. */
		initialData?: ActivityFormSchema;
		day: CalendarDate;
		foodEntries: Row<'FoodEntry'>[];
		/** The day's activity without the entry in this form. */
		otherActivities: Row<'ActivityEntry'>[];
		activityPreferences: Row<'ActivityPreferences'> | null;
		macroMetrics: Row<'MacroMetrics'> | null;
		macroTargets: Row<'MacroTargets'> | null;
		formId: string;
		onSubmit: (data: ActivityFormSchema) => Promise<void>;
		submit: Snippet;
	};
	let {
		initialData,
		day,
		foodEntries,
		otherActivities,
		activityPreferences,
		macroMetrics,
		macroTargets,
		formId,
		onSubmit,
		submit
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(initialData, zod4(activityFormSchema)), {
		SPA: true,
		validators: zod4Client(activityFormSchema),
		onUpdate: async ({ form }) => {
			if (!form.valid) return toast.error(m['errors.formInvalid']());
			await onSubmit(form.data);
		}
	});
	const { form: formData, enhance } = form;

	// An empty or half-typed number counts as nothing, so both bars show where the day stands.
	let calories = $derived(Math.max(0, Number($formData.calories) || 0));

	const balanceWith = (activityEntries: { calories: number }[]) =>
		dayBalance({
			metrics: macroMetrics,
			weeklyCaloricChange: macroTargets?.weeklyCaloricChange ?? 0,
			foodEntries,
			activityEntries,
			finished: day.compare(today(getLocalTimeZone())) < 0
		});
	let before = $derived(balanceWith(otherActivities));
	let after = $derived(balanceWith([...otherActivities, { calories }]));

	/** A new entry is a blank page with one thing to do, so typing can start at once. */
	const focusWhenNew = (node: HTMLElement) => {
		if (!initialData) node.focus();
	};
</script>

<form use:enhance id={formId} class="contents">
	<Card.Root>
		<Card.Header>
			<Card.Title class="wrap-anywhere">
				{$formData.name.trim() || m['foodDiary.newActivity']()}
			</Card.Title>
			<Card.Description>{formatDate(day.toDate(getLocalTimeZone()), 'short')}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<!-- Without a calorie goal there is nothing to compare with. -->
			{#if before && after}
				<DayBalanceBars
					{before}
					{after}
					beforeLabel={initialData
						? m['foodDiary.balance.without']()
						: m['foodDiary.balance.now']()}
				/>
			{/if}
			<Form.Field {form} name="name">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<ActivityIcon class="size-4" />
							{m['foodDiary.activityName']()}
						</Form.Label>
						<InputGroup.Root>
							<InputGroup.Input
								{...props}
								type="text"
								autocomplete="off"
								bind:value={$formData.name}
								{@attach focusWhenNew}
							/>
						</InputGroup.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="calories">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<FlameIcon class="size-4" />
							{m['foodDiary.activityCalories']()}
						</Form.Label>
						<!-- With a whole step, the browser would cover our message with its own, in its language. -->
						<InputGroup.Root>
							<InputGroup.Input
								{...props}
								type="number"
								inputmode="numeric"
								step="any"
								bind:value={$formData.calories}
							/>
							<InputGroup.Addon align="inline-end">kcal</InputGroup.Addon>
						</InputGroup.Root>
					{/snippet}
				</Form.Control>
				{#if activityPreferences?.adjustmentType === 'Dynamic'}
					<Form.Description>{m['foodDiary.activityStepsCounted']()}</Form.Description>
				{/if}
				<Form.FieldErrors />
			</Form.Field>
		</Card.Content>
	</Card.Root>

	{@render submit()}
</form>
