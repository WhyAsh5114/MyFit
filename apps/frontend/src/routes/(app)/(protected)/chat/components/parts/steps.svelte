<!--
	@component
	What the assistant did before it answered, on one line: what it is doing now, then what it checked.
	The line opens to list each lookup. Its thinking is never shown.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import {
		isLookup,
		type LookupPart,
		type StepPart
	} from '#lib/features/assistant/chat/group-parts.js';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import SearchIcon from '@lucide/svelte/icons/search';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { cardFor } from './tools/tool-cards.js';
	import Sources from './sources.svelte';
	import Thinking from './thinking.svelte';

	/** `working`: the reply is still coming and hasn't got past these steps. */
	const { steps, working }: { steps: StepPart[]; working: boolean } = $props();

	const lookups = $derived(steps.filter(isLookup));
	const running = $derived(
		lookups.findLast(({ state }) => state === 'input-streaming' || state === 'input-available')
	);
	const checked = $derived(sources(lookups.filter(({ state }) => state === 'output-available')));
	const failed = $derived(sources(lookups.filter(({ state }) => state === 'output-error')));

	/** The pages every web search found, each once. */
	const pages = $derived(
		lookups
			.flatMap((part) =>
				part.type === 'tool-webSearch' && part.state === 'output-available'
					? part.output.results
					: []
			)
			.filter(({ url }, index, all) => all.findIndex((page) => page.url === url) === index)
	);

	function sourceOf({ type }: LookupPart) {
		switch (type) {
			case 'tool-readFoodEntries':
				return m['chat.sourceDiary']();
			case 'tool-readActivityEntries':
				return m['chat.sourceActivity']();
			case 'tool-readRecipes':
				return m['chat.sourceRecipes']();
			case 'tool-searchFoods':
				return m['chat.sourceFoods']();
			case 'tool-webSearch':
				return m['chat.sourceWeb']();
		}
	}

	/** Each place once, however many times it was looked in. */
	function sources(parts: LookupPart[]) {
		return [...new Set(parts.map(sourceOf))].join(', ');
	}

	function doing(part: LookupPart) {
		switch (part.type) {
			case 'tool-readFoodEntries':
				return m['chat.readingDiary']();
			case 'tool-readActivityEntries':
				return m['chat.readingActivity']();
			case 'tool-readRecipes':
				return m['chat.readingRecipes']();
			case 'tool-searchFoods':
				return m['chat.searchingFoods']({ query: part.input?.query ?? '' });
			case 'tool-webSearch':
				return m['chat.searchingWeb']({ query: part.input?.query ?? '' });
		}
	}
</script>

{#if lookups.length === 0}
	{#if working}<Thinking />{/if}
{:else if working || checked || failed}
	<Collapsible.Root class="w-full min-w-0">
		<!-- The negative margin hides the hit area's extra height from the layout. -->
		<Collapsible.Trigger
			class="group -my-2.5 flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-md text-start text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			{#if working}
				<!-- Hidden, or its "Loading" would be the button's whole name. -->
				<span aria-hidden="true" class="shrink-0"><Spinner /></span>
				<span class="min-w-0 truncate">
					{running ? doing(running) : m['chat.thinking']()}
				</span>
			{:else if checked}
				<SearchIcon class="size-4 shrink-0" />
				<span class="min-w-0 truncate">{m['chat.checked']({ sources: checked })}</span>
			{:else}
				<TriangleAlertIcon class="size-4 shrink-0" />
				<span class="min-w-0 truncate">{m['chat.checkFailed']({ sources: failed })}</span>
			{/if}
			<ChevronDownIcon
				class="size-4 shrink-0 transition-transform duration-150 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
			/>
		</Collapsible.Trigger>
		<Collapsible.Content>
			<div class="ms-2 mt-2 flex flex-col gap-2 border-s ps-4">
				{#each lookups as part (part.toolCallId)}
					{@const Card = cardFor(part)}
					<Card {part} active={false} />
				{/each}
				{#if pages.length > 0}<Sources sources={pages} />{/if}
			</div>
		</Collapsible.Content>
	</Collapsible.Root>
{/if}
