<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Item from '#lib/components/ui/item/index.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { docSummary } from '../docs.js';

	type Props = { pages: ReturnType<typeof docSummary>[] };
	let { pages }: Props = $props();
</script>

<div class="flex flex-col rounded-lg border">
	{#each pages as page (page.slug)}
		<Item.Root
			class="rounded-none border-0 border-border bg-card py-3 not-last:border-b first:rounded-t-lg last:rounded-b-lg"
		>
			{#snippet child({ props })}
				<a href={resolve(`docs/${page.slug}`)} {...props}>
					<Item.Content>
						<Item.Title>{page.title}</Item.Title>
						<Item.Description class="line-clamp-none">{page.summary}</Item.Description>
					</Item.Content>
					<ChevronRightIcon class="size-4 shrink-0 text-muted-foreground" />
				</a>
			{/snippet}
		</Item.Root>
	{/each}
</div>
