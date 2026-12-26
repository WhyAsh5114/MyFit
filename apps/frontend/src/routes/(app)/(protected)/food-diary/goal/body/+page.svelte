<script lang="ts">
	import * as Form from '#lib/components/ui/form/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { ChevronDownIcon } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { bodySchema } from '#lib/features/food-diary/goal/schema.js';
	import PartForm from '../components/part-form.svelte';
	import { useSavePart } from '../components/use-save-part.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const savePart = useSavePart('body');
	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(data.goal.body ?? {}, zod4(bodySchema)), {
		SPA: true,
		validators: zod4Client(bodySchema),
		resetForm: false,
		onUpdate: async ({ form }) => {
			if (form.valid) await savePart.save(data.ownerId, { body: form.data });
		}
	});
	const { form: formData, enhance } = form;
</script>

<PartForm
	part="body"
	{enhance}
	goal={{ ...data.goal, body: $formData }}
	isSaving={savePart.isPending}
>
	<div class="grid grid-cols-2 gap-2">
		<Form.Field {form} name="bodyweight">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m['foodDiary.metrics.bodyweight']()}</Form.Label>
					<InputGroup.Root>
						<InputGroup.Input
							{...props}
							bind:value={$formData.bodyweight}
							type="number"
							inputmode="decimal"
							step={0.01}
						/>
						<InputGroup.Addon align="inline-end">
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<InputGroup.Button
											{...props}
											variant="ghost"
											aria-label={m['foodDiary.metrics.unit']()}
										>
											{$formData.bodyweightUnit ?? m['foodDiary.metrics.pickUnit']()}
											<ChevronDownIcon />
										</InputGroup.Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="end">
									<DropdownMenu.Item onclick={() => ($formData.bodyweightUnit = 'kg')}>
										kg
									</DropdownMenu.Item>
									<DropdownMenu.Item onclick={() => ($formData.bodyweightUnit = 'lb')}>
										lb
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		<Form.Field {form} name="height">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m['foodDiary.metrics.height']()}</Form.Label>
					<InputGroup.Root>
						<InputGroup.Input
							{...props}
							bind:value={$formData.height}
							type="number"
							inputmode="decimal"
							step={0.01}
						/>
						<InputGroup.Addon align="inline-end">
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<InputGroup.Button
											{...props}
											variant="ghost"
											aria-label={m['foodDiary.metrics.unit']()}
										>
											{$formData.heightUnit ?? m['foodDiary.metrics.pickUnit']()}
											<ChevronDownIcon />
										</InputGroup.Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="end">
									<DropdownMenu.Item onclick={() => ($formData.heightUnit = 'cm')}>
										cm
									</DropdownMenu.Item>
									<DropdownMenu.Item onclick={() => ($formData.heightUnit = 'in')}>
										in
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		<Form.Field {form} name="age">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m['foodDiary.metrics.age']()}</Form.Label>
					<InputGroup.Root>
						<InputGroup.Input
							{...props}
							bind:value={$formData.age}
							type="number"
							inputmode="numeric"
						/>
						<InputGroup.Addon align="inline-end">
							<InputGroup.Text>{m['foodDiary.metrics.yearsUnit']()}</InputGroup.Text>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		<Form.Field {form} name="bodyFatPercentage">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m['foodDiary.metrics.bodyFatPercentage']()}</Form.Label>
					<InputGroup.Root>
						<InputGroup.Input
							{...props}
							bind:value={$formData.bodyFatPercentage}
							type="number"
							inputmode="decimal"
							step={0.01}
						/>
						<InputGroup.Addon align="inline-end">
							<InputGroup.Text>%</InputGroup.Text>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		<Form.Fieldset {form} name="gender" class="col-span-full">
			<Form.Legend class="label-mono">{m['foodDiary.metrics.gender']()}</Form.Legend>
			<RadioGroup.Root bind:value={$formData.gender} class="col-span-full grid grid-cols-2 gap-2">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label
							for="gender-male"
							class="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-4 py-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/10 has-data-[state=checked]:text-primary dark:bg-input/30 dark:has-data-[state=checked]:bg-primary/10"
						>
							<RadioGroup.Item
								value="Male"
								class="absolute inset-0 size-full opacity-0"
								aria-label={m['foodDiary.metrics.male']()}
								{...props}
							/>
							{m['foodDiary.metrics.male']()}
						</Form.Label>
					{/snippet}
				</Form.Control>
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label
							for="gender-female"
							class="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-4 py-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/10 has-data-[state=checked]:text-primary dark:bg-input/30 dark:has-data-[state=checked]:bg-primary/10"
						>
							<RadioGroup.Item
								value="Female"
								class="absolute inset-0 size-full opacity-0"
								aria-label={m['foodDiary.metrics.female']()}
								{...props}
							/>
							{m['foodDiary.metrics.female']()}
						</Form.Label>
					{/snippet}
				</Form.Control>
			</RadioGroup.Root>
			<Form.FieldErrors />
		</Form.Fieldset>
	</div>
</PartForm>
