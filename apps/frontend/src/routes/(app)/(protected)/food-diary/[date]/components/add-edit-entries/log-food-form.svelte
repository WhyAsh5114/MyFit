<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import CircleCheckBigIcon from '@lucide/svelte/icons/circle-check-big';
	import posthog from 'posthog-js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import type { FoodEntryFormSchema } from '#lib/features/food-diary/food-entry/model/schema.js';
	import { useCreateFoodEntry } from '#lib/features/food-diary/food-entry/mutations/create.js';
	import { m } from '#lib/paraglide/messages.js';
	import FoodEntryForm from './food-entry-form.svelte';

	type Props = Omit<ComponentProps<typeof FoodEntryForm>, 'formId' | 'onSubmit' | 'submit'> & {
		userId: string;
		/** Where the food came from, for analytics. */
		source: 'search' | 'manual' | 'history';
	};
	let { userId, source, ...formProps }: Props = $props();

	const createFoodEntry = useCreateFoodEntry();

	async function handleSubmit(form: FoodEntryFormSchema) {
		const created = await createFoodEntry.mutateAsync({ data: form, userId });
		posthog.capture('food_entry_created', { source });
		markRecentChange(created.id);
		await goto(resolve(`food-diary/${page.params.date}`));
	}
</script>

<!-- The form a new food is logged from, whichever page it was picked on. -->
<FoodEntryForm {...formProps} formId="create-food-entry-form" onSubmit={handleSubmit}>
	{#snippet submit()}
		<Button
			type="submit"
			class="mt-auto"
			form="create-food-entry-form"
			disabled={createFoodEntry.isPending}
		>
			{#if createFoodEntry.isPending}
				<Spinner />
			{:else}
				{m['foodDiary.logFood']()}
				<CircleCheckBigIcon />
			{/if}
		</Button>
	{/snippet}
</FoodEntryForm>
