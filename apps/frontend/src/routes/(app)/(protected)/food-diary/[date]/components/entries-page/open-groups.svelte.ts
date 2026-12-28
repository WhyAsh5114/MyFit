/**
 * The meals and activity the user has open in the diary, as `{day}:{group}`. Groups start closed, so
 * the whole day fits on the screen. Kept outside the page, so a group is still open after going back
 * from one of its entries, and only in memory, so the diary starts closed again next time.
 */
const openGroups = $state<Record<string, boolean>>({});

export const isGroupOpen = (key: string) => openGroups[key] ?? false;

export function setGroupOpen(key: string, open: boolean) {
	openGroups[key] = open;
}
