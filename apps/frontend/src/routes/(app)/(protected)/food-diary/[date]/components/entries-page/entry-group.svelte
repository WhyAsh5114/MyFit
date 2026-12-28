<!-- One meal, or the day's activity: a header with the total that opens to its entries, and + to add. -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { page } from '$app/state';
	import type { ResolvedPathname } from '$app/types';
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { formatNumber } from '#lib/format.js';
	import { isRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { isGroupOpen, setGroupOpen } from './open-groups.svelte.js';

	type Props = {
		/** Tells this group from the day's others. */
		id: string;
		title: string;
		icon?: Snippet;
		kcal: number;
		/** Shown before the total while the group has entries. */
		details?: Snippet;
		entryIds: string[];
		addHref: ResolvedPathname;
		addLabel: string;
		/** The entries, one `Item` each. */
		children: Snippet;
	};
	let { id, title, icon, kcal, details, entryIds, addHref, addLabel, children }: Props = $props();

	const key = $derived(`${page.params.date}:${id}`);

	// Before the DOM updates, so an entry that was just logged is there to scroll to and highlight.
	$effect.pre(() => {
		if (entryIds.some(isRecentChange)) untrack(() => setGroupOpen(key, true));
	});
</script>

<div class="flex flex-col overflow-hidden rounded-lg border shadow-sm">
	{#if entryIds.length === 0}
		<!-- Nothing to open, so all of it adds. -->
		<Item.Root class="min-h-12 rounded-lg border-0 bg-card py-0 ps-4 pe-0.5">
			{#snippet child({ props })}
				<a href={addHref} aria-label={addLabel} {...props}>
					<Item.Title class="min-w-0 flex-1 font-semibold wrap-anywhere">
						{title}
						{@render icon?.()}
					</Item.Title>
					<span class="grid size-11 place-items-center">
						<PlusIcon class="size-4" strokeWidth={2.5} />
					</span>
				</a>
			{/snippet}
		</Item.Root>
	{:else}
		<Accordion.Root
			type="single"
			bind:value={() => (isGroupOpen(key) ? key : ''), (value) => setGroupOpen(key, value === key)}
		>
			<Accordion.Item value={key}>
				<div class="relative bg-card">
					<!-- The chevron follows the title; its column also keeps a long title clear of the +. -->
					<Accordion.Trigger
						class="grid grid-cols-[minmax(0,auto)_minmax(3.25rem,1fr)] items-center gap-x-1.5 gap-y-1 rounded-lg px-[calc(--spacing(4)-1px)] py-[calc(--spacing(3)-1px)] hover:no-underline **:data-[slot=accordion-trigger-icon]:col-start-2 **:data-[slot=accordion-trigger-icon]:row-start-1 **:data-[slot=accordion-trigger-icon]:ml-0"
					>
						<span
							class="col-start-1 row-start-1 flex items-center gap-2 font-semibold wrap-anywhere"
						>
							{title}
							{@render icon?.()}
						</span>
						<span
							class="col-span-2 row-start-2 flex gap-3 text-xs font-normal text-muted-foreground tabular-nums"
						>
							{@render details?.()}
							<span class="ml-auto whitespace-nowrap">
								{formatNumber(kcal)}{m['foodDiary.kcalUnit']()}
							</span>
						</span>
					</Accordion.Trigger>
					<!-- Beside the trigger, not in it: a link can't sit inside a button. -->
					<Button
						variant="ghost"
						size="icon"
						class="absolute end-0.5 top-0 size-11"
						href={addHref}
						aria-label={addLabel}
					>
						<PlusIcon strokeWidth={2.5} />
					</Button>
				</div>
				<Accordion.Content class="pb-0 [&_a]:no-underline [&_p:not(:last-child)]:mb-0">
					{@render children()}
				</Accordion.Content>
			</Accordion.Item>
		</Accordion.Root>
	{/if}
</div>
