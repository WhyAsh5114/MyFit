<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		description?: string;
		/** Before the title, such as the part's icon. */
		media?: Snippet;
		/** After the title, such as an edit button. */
		action?: Snippet;
	};
	let { title, description, media, action }: Props = $props();
</script>

<!-- A form sits on the page, not in a card, so this is its heading. -->
<div class="flex items-center gap-3">
	{@render media?.()}
	<div class="flex min-w-0 grow flex-col gap-0.5">
		<h1 class="text-lg font-semibold wrap-anywhere">{title}</h1>
		{#if description}
			<p class="text-sm text-muted-foreground">{description}</p>
		{/if}
	</div>
	{@render action?.()}
</div>
