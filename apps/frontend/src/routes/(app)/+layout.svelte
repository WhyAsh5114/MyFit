<script lang="ts">
	import { snapshot } from '$app/navigation';
	import { page } from '$app/state';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { accountSession } from '#lib/services/account/account-session.svelte.js';
	import AppSidebar from './components/app-sidebar.svelte';
	import LinkBreadcrumbs from './components/link-breadcrumbs.svelte';
	import SyncComponent from './components/sync-component.svelte';

	let { children, data } = $props();

	// Pages show only while the account is ready and their data was read for it, so a switch never
	// leaves the other account's data on screen.
	const showing = $derived(
		accountSession.ownerId !== undefined && data.ownerId === accountSession.ownerId
	);

	// Pages scroll inside this viewport, which stays mounted between them, so SvelteKit's own scroll
	// handling (for the window) doesn't reach it: open a new page at the top, and return to the old
	// position on Back. Opening a drawer also adds a history entry, so only a new path resets.
	let viewport = $state<HTMLElement | null>(null);
	let shownPath = page.url.pathname;
	function scrollTo(top: number) {
		shownPath = page.url.pathname;
		if (viewport) viewport.scrollTop = top;
	}
	snapshot({
		id: 'page-scroll',
		capture: () => viewport?.scrollTop ?? 0,
		restore: scrollTo,
		reset: () => {
			if (page.url.pathname !== shownPath) scrollTo(0);
		}
	});
</script>

{#if showing && page.data.fullScreen}
	<main class="h-dvh">{@render children?.()}</main>
{:else if showing}
	<Sidebar.Provider>
		<AppSidebar />
		<div class="mx-auto flex h-dvh w-full max-w-xl flex-col pb-[env(safe-area-inset-bottom)]">
			<header
				class="sticky top-0 z-50 flex min-h-12 items-center gap-3 bg-background/80 px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 backdrop-blur-sm"
			>
				<Sidebar.Trigger />
				<Separator orientation="vertical" class="mr-2 h-full" />
				<LinkBreadcrumbs />
				{#if data.ownerId}
					<SyncComponent />
				{/if}
			</header>
			<ScrollArea
				bind:viewportRef={viewport}
				type="scroll"
				class="min-h-0 w-full flex-1"
				viewportClass="*:flex *:flex-col"
			>
				<main class="flex w-full grow flex-col gap-2 p-4 pt-2">
					{@render children?.()}
				</main>
			</ScrollArea>
		</div>
	</Sidebar.Provider>
{/if}
