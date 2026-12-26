<script lang="ts">
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import SquarePenIcon from '@lucide/svelte/icons/square-pen';
	import TrashIcon from '@lucide/svelte/icons/trash';
	import type { Row } from '@myfit/shared/client';
	import posthog from 'posthog-js';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import type { ActivityFormSchema } from '#lib/features/food-diary/activity-entry/model/schema.js';
	import { useCreateActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/create.js';
	import { useDeleteActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/delete.js';
	import { useUpdateActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/update.js';
	import { m } from '#lib/paraglide/messages.js';
	import ActivityForm from '../../components/add-edit-entries/activity-form.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	const createActivityEntry = useCreateActivityEntry();
	const updateActivityEntry = useUpdateActivityEntry();
	const deleteActivityEntry = useDeleteActivityEntry();

	let diary = $derived(resolve(`food-diary/${data.day.toString()}`));

	async function handleSubmit(form: ActivityFormSchema) {
		await updateActivityEntry.mutateAsync({
			data: form,
			id: params.entryId,
			userId: data.ownerId
		});
		posthog.capture('activity_entry_updated');
		markRecentChange(params.entryId);
		await goto(diary);
	}

	/**
	 * Puts the entry back and highlights it on the diary the user has returned to. It is stored as a
	 * new entry, so the old id is left behind.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the id is dropped on purpose
	async function undoDelete({ id, ...entry }: Row<'ActivityEntry'>) {
		const restored = await createActivityEntry.mutateAsync(entry);
		posthog.capture('activity_entry_restored');
		markRecentChange(restored.id);
	}

	async function deleteEntry() {
		const deleted = await deleteActivityEntry.mutateAsync({
			id: params.entryId,
			userId: data.ownerId
		});
		if (deleted) {
			posthog.capture('activity_entry_deleted');
			toast(m['foodDiary.foodEntryDeleted'](), {
				duration: 6000,
				action: { label: m['common.undo'](), onClick: () => void undoDelete(deleted) }
			});
		}
		await goto(diary);
	}
</script>

{#if data.activityEntry === null}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SearchXIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.noActivityFound']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.noActivityFoundDescription']()}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button href={diary}>{m['foodDiary.backToDiary']()}</Button>
		</Empty.Content>
	</Empty.Root>
{:else}
	<ActivityForm
		initialData={{ name: data.activityEntry.name, calories: data.activityEntry.calories }}
		day={data.day}
		foodEntries={data.foodEntries}
		otherActivities={data.activityEntries.filter((entry) => entry.id !== params.entryId)}
		activityPreferences={data.activityPreferences}
		macroMetrics={data.macroMetrics}
		macroTargets={data.macroTargets}
		formId="edit-activity-entry-form"
		onSubmit={handleSubmit}
	>
		{#snippet submit()}
			<div class="mt-auto grid grid-cols-2 gap-2">
				<Button
					type="button"
					disabled={deleteActivityEntry.isPending}
					onclick={deleteEntry}
					variant="destructive"
				>
					{#if deleteActivityEntry.isPending}
						<Spinner />
					{:else}
						<TrashIcon />
						{m['foodDiary.deleteEntry']()}
					{/if}
				</Button>
				<Button
					type="submit"
					form="edit-activity-entry-form"
					disabled={updateActivityEntry.isPending}
				>
					{#if updateActivityEntry.isPending}
						<Spinner />
					{:else}
						{m['foodDiary.updateEntry']()}
						<SquarePenIcon />
					{/if}
				</Button>
			</div>
		{/snippet}
	</ActivityForm>
{/if}
