<script lang="ts">
	import CircleCheckBigIcon from '@lucide/svelte/icons/circle-check-big';
	import posthog from 'posthog-js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { momentOnDay } from '#lib/features/food-diary/_common/day-bounds.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
	import type { ActivityFormSchema } from '#lib/features/food-diary/activity-entry/model/schema.js';
	import { useCreateActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/create.js';
	import { m } from '#lib/paraglide/messages.js';
	import ActivityForm from '../components/add-edit-entries/activity-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const createActivityEntry = useCreateActivityEntry();

	async function handleSubmit(form: ActivityFormSchema) {
		const day = data.day.toString();
		const created = await createActivityEntry.mutateAsync(
			activityFormToActivityEntry(form, momentOnDay(day), data.ownerId)
		);
		posthog.capture('activity_entry_created');
		markRecentChange(created.id);
		await goto(resolve(`food-diary/${day}`));
	}
</script>

<ActivityForm
	day={data.day}
	foodEntries={data.foodEntries}
	otherActivities={data.activityEntries}
	activityPreferences={data.activityPreferences}
	macroMetrics={data.macroMetrics}
	macroTargets={data.macroTargets}
	formId="create-activity-entry-form"
	onSubmit={handleSubmit}
>
	{#snippet submit()}
		<Button
			type="submit"
			form="create-activity-entry-form"
			class="mt-auto"
			disabled={createActivityEntry.isPending}
		>
			{#if createActivityEntry.isPending}
				<Spinner />
			{:else}
				{m['foodDiary.logActivity']()}
				<CircleCheckBigIcon />
			{/if}
		</Button>
	{/snippet}
</ActivityForm>
