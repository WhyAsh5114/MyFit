<script lang="ts">
	import * as Item from '#lib/components/ui/item/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { CheckIcon, PlusIcon } from '@lucide/svelte';

	type Props = {
		name: string;
		detail: string;
		/** The food's page, to change the amount first. Without it, the + is the row's only action. */
		href?: string;
		/** The + button: a link, or an action that adds the food straight away. */
		action: { label: string; href: string } | { label: string; onclick: () => void };
		pending?: boolean;
		disabled?: boolean;
		/** Already added, as in the recipe's food picker: the button shows a check. */
		selected?: boolean;
	};
	let {
		name,
		detail,
		href,
		action,
		pending = false,
		disabled = false,
		selected = false
	}: Props = $props();
</script>

{#snippet text()}
	<Item.Title class="block! w-full! min-w-0 truncate">{name}</Item.Title>
	<Item.Description class="tabular-nums">{detail}</Item.Description>
{/snippet}

<!-- The link and the button are siblings: a button inside a link would also navigate. -->
<Item.Root class="flex-nowrap gap-2 bg-card py-1.5 pe-1.5 shadow-sm">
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
				aria-pressed={selected ? true : undefined}
				class="rounded-full"
				variant={selected ? 'default' : 'outline'}
			>
				{#if pending}<Spinner />{:else if selected}<CheckIcon />{:else}<PlusIcon />{/if}
			</Button>
		{/if}
	</Item.Actions>
</Item.Root>
