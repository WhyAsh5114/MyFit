<script lang="ts">
	import ActivityFields from '#lib/components/goal/activity-fields.svelte';
	import { useActivityForm } from '#lib/components/goal/activity-form.svelte.js';
	import PartForm from '../components/part-form.svelte';
	import { useSavePart } from '../components/use-save-part.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const savePart = useSavePart('activity');
	// svelte-ignore state_referenced_locally
	const activity = useActivityForm(data.goal.activity, (activity) =>
		savePart.save(data.ownerId, { activity })
	);
	const { form: formData, enhance } = activity.form;
</script>

<PartForm
	part="activity"
	{enhance}
	goal={{ ...data.goal, activity: $formData }}
	isSaving={savePart.isPending}
>
	<ActivityFields {activity} body={data.goal.body} />
</PartForm>
