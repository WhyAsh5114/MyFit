<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import GripVerticalIcon from '@lucide/svelte/icons/grip-vertical';
	import TrashIcon from '@lucide/svelte/icons/trash';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		name: string;
		class?: string;
		gripAttachment?: Attachment<HTMLElement>;
		inputProps?: Omit<HTMLInputAttributes, 'type' | 'files'>;
		onchange?: (e: Event & { currentTarget: HTMLInputElement }) => void;
		onDelete?: () => void;
	};

	let {
		name,
		class: className,
		gripAttachment,
		inputProps = {},
		onchange,
		onDelete
	}: Props = $props();
</script>

<Item.Root variant="outline" class={cn('bg-card p-2', className)}>
	<Item.Actions>
		<div {@attach gripAttachment} class="tap relative">
			<Button
				class="pointer-events-none"
				size="icon-sm"
				variant="secondary"
				aria-label={m['foodDiary.reorderMeal']()}
			>
				<GripVerticalIcon class="size-4" />
			</Button>
		</div>
	</Item.Actions>
	<Item.Content>
		<Input
			type="text"
			{...inputProps}
			value={name}
			placeholder={m['foodDiary.mealNamePlaceholder']()}
			{onchange}
			readonly={!onchange}
		/>
	</Item.Content>
	<Item.Actions>
		<Button
			type="button"
			size="icon-sm"
			variant="destructive"
			class={cn({ 'pointer-events-none': !onDelete })}
			onclick={onDelete}
			aria-label={m['foodDiary.deleteMeal']()}
		>
			<TrashIcon />
		</Button>
	</Item.Actions>
</Item.Root>
