<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { cn } from '#lib/utils.js';
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { MediaQuery } from 'svelte/reactivity';

	let {
		open = $bindable(true),
		entered = $bindable(false),
		title,
		description,
		dismissible = true,
		closeLabel,
		fitContent = false,
		onclose,
		children,
		footer
	}: {
		/**
		 * Bind it for a panel the user opens, to a `HistoryOverlay` so Back closes it. A dialog the
		 * app raises leaves it out: it is open while it is mounted.
		 */
		open?: boolean;
		/** Becomes `true` once the open animation finishes, so child animations can wait for it. */
		entered?: boolean;
		title: string;
		/** Plain text, or a snippet when the description needs markup such as a shimmer. */
		description: string | Snippet;
		/** Whether Escape, an outside click, a swipe or the close button may close it. */
		dismissible?: boolean;
		closeLabel?: string;
		/** From 768px, makes the dialog as wide as its content, for a picture, instead of a fixed width. */
		fitContent?: boolean;
		/** Called when the user dismisses it. */
		onclose?: () => void;
		children?: Snippet;
		/** The actions. The first focusable one gets focus, so put the safe action first. */
		footer?: Snippet;
	} = $props();

	const isDesktop = new MediaQuery('(min-width: 768px)');

	$effect(() => {
		if (!open) {
			entered = false;
			return;
		}
		if (prefersReducedMotion.current) {
			entered = true;
			return;
		}
		if (entered) return;
		// Fallback in case the CSS open animation is skipped and `animationend` never fires.
		const timer = setTimeout(
			() => {
				entered = true;
			},
			isDesktop.current ? 150 : 340
		);
		return () => clearTimeout(timer);
	});

	function handleAnimationEnd(event: AnimationEvent) {
		if (event.target === event.currentTarget && open) {
			entered = true;
		}
	}

	function changeOpen(value: boolean) {
		if (value || !dismissible) return;
		open = false;
		onclose?.();
	}
</script>

{#snippet text()}
	{#if typeof description === 'string'}
		{description}
	{:else}
		{@render description()}
	{/if}
{/snippet}

{#if isDesktop.current}
	<Dialog.Root bind:open={() => open, changeOpen}>
		<Dialog.Content
			showCloseButton={dismissible}
			{closeLabel}
			onanimationend={handleAnimationEnd}
			class={cn({ 'w-max sm:max-w-[min(100%-2rem,56rem)] sm:min-w-md': fitContent })}
		>
			<Dialog.Header>
				<Dialog.Title>{title}</Dialog.Title>
				<Dialog.Description>{@render text()}</Dialog.Description>
			</Dialog.Header>
			{@render children?.()}
			{#if footer}
				<Dialog.Footer>{@render footer()}</Dialog.Footer>
			{/if}
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<Drawer.Root bind:open={() => open, changeOpen} {dismissible} autoFocus>
		<Drawer.Content onanimationend={handleAnimationEnd}>
			<Drawer.Header class="text-start">
				<Drawer.Title>{title}</Drawer.Title>
				<Drawer.Description>{@render text()}</Drawer.Description>
			</Drawer.Header>
			{#if children}
				<div class="px-4">{@render children()}</div>
			{/if}
			<!-- Kept without actions too: its padding is the space below the content. -->
			<Drawer.Footer>{@render footer?.()}</Drawer.Footer>
		</Drawer.Content>
	</Drawer.Root>
{/if}
