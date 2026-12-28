import type { Attachment } from 'svelte/attachments';

/**
 * How long a change stays marked. It must outlast the highlight animation, which only starts once
 * the screen has loaded, and a re-render after that must not replay it.
 */
const HOLD_MS = 4000;

/**
 * The records the user just created or changed, so the screen they land on can show them. Usually
 * one; logging a recipe marks every entry it created.
 */
export const recentChange = $state<{ ids: string[] }>({ ids: [] });

let timer: ReturnType<typeof setTimeout> | undefined;

/** Mark records before navigating to the list that shows them. */
export function markRecentChange(...ids: string[]) {
	recentChange.ids = ids;
	clearTimeout(timer);
	timer = setTimeout(() => (recentChange.ids = []), HOLD_MS);
}

/** Whether `id` is one of the records just changed. */
export const isRecentChange = (id: string) => recentChange.ids.includes(id);

/** Scrolls the element into view when it is the first record that was just changed. */
export function revealIfRecent(id: string): Attachment<HTMLElement> {
	return (node) => {
		if (recentChange.ids[0] !== id) return;
		// The height of `scroll-fade-y`, so the record doesn't stop inside the faded edge.
		node.style.scrollMarginBlock = '2.5rem';
		node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	};
}
