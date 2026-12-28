<!-- Makes the `Attachment.Root` around it open its photo, whole, in a responsive dialog. -->
<script lang="ts">
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import * as Attachment from '#lib/components/ui/attachment/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** Tells this photo from the others on the page, and stays the same after a reload. */
		id: string;
		src: string;
	};
	let { id, src }: Props = $props();

	// The photo's id never changes: each one has its own viewer.
	// svelte-ignore state_referenced_locally
	const viewer = new HistoryOverlay(`chat-photo:${id}`);
</script>

<Attachment.Trigger aria-label={m['chat.viewPhoto']()} onclick={() => (viewer.open = true)} />

<ResponsiveDialog
	bind:open={() => viewer.open, (open) => (viewer.open = open)}
	title={m['chat.photo']()}
	description={m['chat.attachedByYou']()}
	fitContent
>
	<!-- Scaled down to fit both ways, never cropped. The height left out is the dialog's own
		header, footer and padding, so neither a panorama nor a long screenshot scrolls. -->
	<img
		{src}
		alt={m['chat.attachedByYou']()}
		draggable="false"
		class="mx-auto block max-h-[calc(80vh-14rem)] max-w-full rounded-lg object-contain md:max-h-[calc(100vh-16rem)]"
	/>
	{#snippet footer()}
		<Button variant="outline" onclick={() => (viewer.open = false)}>{m['common.done']()}</Button>
	{/snippet}
</ResponsiveDialog>
