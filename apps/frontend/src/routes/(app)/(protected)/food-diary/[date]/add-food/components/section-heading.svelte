<script lang="ts">
	import type { Component } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	type Props = {
		title: string;
		/** At the end of the row. The caller resolves `href`. */
		link?: { label: string; href: string; icon: Component };
	};
	let { title, link }: Props = $props();
</script>

<!-- 44px tall for the link, with the text at the bottom so it sits with its own list. -->
<div class="flex h-11 items-end justify-between">
	<h2 class="pb-1 text-sm font-medium text-muted-foreground">{title}</h2>
	{#if link}
		<!-- The negative margin cancels the space inside the icon, so it ends where the rows end. -->
		<Button
			variant="ghost"
			size="sm"
			class="-me-1 h-11 items-end pe-0! pb-[3px] hover:bg-transparent dark:hover:bg-transparent [&_svg]:mb-0.5"
			href={link.href}
		>
			{link.label}<link.icon />
		</Button>
	{/if}
</div>
