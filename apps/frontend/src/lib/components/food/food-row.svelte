<script lang="ts">
	import * as Item from '#lib/components/ui/item/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { cn } from '#lib/utils.js';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';

	type Props = {
		/** The row's record, so the row shows itself after that record is created or changed. */
		id?: string;
		name: string;
		detail: string;
		/** The food's page, to change the amount first. Without it, the + is the row's only action. */
		href?: string;
		/** The + button: a link, or an action that adds the food straight away. */
		action: { label: string; href: string } | { label: string; onclick: () => void };
		pending?: boolean;
		disabled?: boolean;
		/**
		 * Makes the + a toggle, as in the recipe's food picker: when true the food is added and the
		 * button shows a check. Left out, the + only adds.
		 */
		selected?: boolean;
	};
	let {
		id,
		name,
		detail,
		href,
		action,
		pending = false,
		disabled = false,
		selected
	}: Props = $props();
</script>

{#snippet text()}
	<Item.Title class="block! w-full! min-w-0 truncate">{name}</Item.Title>
	<Item.Description class="tabular-nums">{detail}</Item.Description>
{/snippet}

<!--
	The link and the button are siblings: a button inside a link would also navigate.
	A sheet or drawer is the card's colour, so there the row needs a border to stand apart.
-->
<Item.Root
	class={cn(
		'flex-nowrap gap-2 bg-card py-2 ps-3 pe-2 shadow-sm in-data-[slot=drawer-content]:border-border in-data-[slot=sheet-content]:border-border',
		{ 'animate-highlight': id && isRecentChange(id) }
	)}
	{@attach id ? revealIfRecent(id) : undefined}
>
	{#if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass a resolved href -->
		<a {href} class="flex min-h-11 w-px grow flex-col justify-center gap-0.5">{@render text()}</a>
	{:else}
		<div class="flex min-h-11 w-px grow flex-col justify-center gap-0.5">{@render text()}</div>
	{/if}
	<Item.Actions class="shrink-0">
		{#if 'href' in action}
			<Button
				size="icon"
				href={action.href}
				aria-label={action.label}
				class="rounded-full"
				variant="outline"
			>
				<PlusIcon />
			</Button>
		{:else}
			<Button
				size="icon"
				onclick={action.onclick}
				disabled={disabled || pending}
				aria-label={action.label}
				aria-pressed={selected}
				class="rounded-full"
				variant={selected ? 'default' : 'outline'}
			>
				{#if pending}<Spinner />{:else if selected}<CheckIcon />{:else}<PlusIcon />{/if}
			</Button>
		{/if}
	</Item.Actions>
</Item.Root>
