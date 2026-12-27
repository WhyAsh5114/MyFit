<!--
	@component
	The pages the web searches found, so the user can check where a number came from.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import LinkIcon from '@lucide/svelte/icons/link';

	const { sources }: { sources: { title: string; url: string }[] } = $props();

	/** A source's site, which says more at a glance than its full address. */
	function host(url: string) {
		try {
			return new URL(url).hostname.replace(/^www\./, '');
		} catch {
			return url;
		}
	}
</script>

<Collapsible.Root class="w-full min-w-0">
	<!-- The negative margin hides the hit area's extra height, so the row is as tall as the others. -->
	<Collapsible.Trigger
		class="group -my-3 flex min-h-11 max-w-full items-center gap-2 rounded-md text-start text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
	>
		<LinkIcon class="size-4 shrink-0" />
		{m['chat.sources']({ count: sources.length })}
		<ChevronDownIcon
			class="size-4 shrink-0 transition-transform duration-150 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
		/>
	</Collapsible.Trigger>
	<Collapsible.Content>
		<ul class="ms-6 mt-2 flex flex-col text-sm">
			{#each sources as source (source.url)}
				<li>
					<!-- An external source, not an app route. -->
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href={source.url}
						target="_blank"
						rel="noopener noreferrer"
						class="flex min-h-11 flex-col justify-center underline-offset-4 hover:underline"
					>
						<span class="line-clamp-1">{source.title}</span>
						<span class="text-xs text-muted-foreground">{host(source.url)}</span>
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</li>
			{/each}
		</ul>
	</Collapsible.Content>
</Collapsible.Root>
