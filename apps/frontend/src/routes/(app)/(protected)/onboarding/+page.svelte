<script lang="ts">
	import RadioTile from '#lib/components/radio-tile.svelte';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { GENDER_LABELS } from '#lib/features/food-diary/goal/labels.js';
	import { bodySchema } from '#lib/features/food-diary/goal/schema.js';
	import { useCreateDefaultMeals } from '#lib/features/food-diary/meals/mutations/create-defaults.js';
	import { useUpdateUserName } from '#lib/features/user/mutations/update-user-name.js';
	import { setupAccountFormSchema } from '#lib/features/user/schema.js';
	import { m } from '#lib/paraglide/messages.js';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { getOnboarding, isSkip } from './components/onboarding.svelte.js';
	import StepForm from './components/step-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const onboarding = getOnboarding();
	const updateUserName = useUpdateUserName();
	const createDefaultMeals = useCreateDefaultMeals();

	const schema = setupAccountFormSchema.extend({ gender: bodySchema.shape.gender });

	/** Saves the name, and gives the account meals to log to, whether or not a goal follows. */
	async function setUpAccount(name: string | null) {
		if (name !== null) await updateUserName.mutateAsync({ userId: data.ownerId, name });
		await createDefaultMeals.mutateAsync({ userId: data.ownerId });
	}

	// Without a gender yet, the schema's own default starts with neither chosen.
	const { gender } = onboarding.draft;
	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults({ name: data.user?.name ?? '', ...(gender && { gender }) }, zod4(schema)),
		{
			SPA: true,
			validators: zod4Client(schema),
			resetForm: false,
			onSubmit: async ({ submitter, cancel }) => {
				if (!isSkip(submitter)) return;
				cancel();
				// A name that is missing or too short isn't saved, so the next login asks for it again.
				const name = setupAccountFormSchema.safeParse({ name: $formData.name });
				await setUpAccount(name.success ? name.data.name : null);
				if ($formData.gender) onboarding.draft.gender = $formData.gender;
				await onboarding.finishStep(onboarding.bodyChange, { skip: true });
			},
			onUpdate: async ({ form }) => {
				if (!form.valid) return;
				await setUpAccount(form.data.name);
				onboarding.draft.gender = form.data.gender;
				// The gender is saved with the rest of the body, on the next step.
				await onboarding.finishStep(null);
			}
		}
	);
	const { form: formData, enhance } = form;
</script>

<StepForm
	title={m['onboarding.aboutTitle']()}
	description={m['onboarding.aboutDescription']()}
	submitLabel={m['onboarding.start']()}
	{enhance}
>
	<Form.Field {form} name="name">
		<Form.Control>
			{#snippet children({ props })}
				<Form.Label>{m['onboarding.nameLabel']()}</Form.Label>
				<Input {...props} autocomplete="name" bind:value={$formData.name} />
			{/snippet}
		</Form.Control>
		<Form.FieldErrors />
	</Form.Field>
	<Form.Fieldset {form} name="gender">
		<Form.Legend class="label-mono">{m['foodDiary.metrics.gender']()}</Form.Legend>
		<RadioGroup.Root bind:value={$formData.gender} class="grid grid-cols-2 gap-2">
			{#each GENDER_LABELS as { value, label } (value)}
				<Form.Control>
					{#snippet children({ props })}
						<RadioTile {...props} {value} label={label()} />
					{/snippet}
				</Form.Control>
			{/each}
		</RadioGroup.Root>
		<Form.FieldErrors />
	</Form.Fieldset>
</StepForm>
