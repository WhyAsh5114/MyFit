<script lang="ts">
	import ActivityFields from '#lib/components/goal/activity-fields.svelte';
	import { useActivityForm } from '#lib/components/goal/activity-form.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getOnboarding } from '../components/onboarding.svelte.js';
	import StepForm from '../components/step-form.svelte';

	const onboarding = getOnboarding();
	let skip = false;

	const activity = useActivityForm(
		onboarding.draft.activity,
		(activity) => onboarding.finishStep({ activity }, { skip }),
		// Skip the rest always leaves, without a choice that can't be saved.
		() => {
			if (skip) void onboarding.finishStep(null, { skip });
		}
	);
	const { form: formData, enhance } = activity.form;

	// The gauge above the step follows the choice before it is saved.
	$effect(() => {
		onboarding.draft.activity = { ...$formData };
	});
</script>

<StepForm
	title={m['foodDiary.activityTitle']()}
	description={m['onboarding.activityDescription']()}
	{enhance}
	onSubmit={(options) => (skip = options.skip)}
>
	<ActivityFields {activity} body={onboarding.goal.body} />
</StepForm>
