import { dependOn, invalidateKeys, type Depends } from '#lib/data/dependencies.js';

/** Whether this tab owns the app: `pending` until the lock request settles. */
export type TabStatus = 'pending' | 'active' | 'blocked';

/** Gates account views while the tab lock and the logout flow settle. */
export const accountSession = $state<{
	tab: TabStatus;
	/** `saving` syncs the last edits before it signs out; `discarding` gives them up. */
	logout: 'idle' | 'saving' | 'discarding' | 'failed';
	ownerId: string | null | undefined;
}>({
	tab: 'pending',
	logout: 'idle',
	/**
	 * The account the app is showing: `undefined` while it isn't ready (the local database is being
	 * reconciled with the session, or a dialog is waiting for the user), `null` when there is none.
	 */
	ownerId: undefined
});

export const accountKeys = { owner: ['account'] as const };

let accountChangeListeners: Array<() => void> = [];

/**
 * Runs `listener` when the account on screen is replaced by another one, or signed out, so state
 * kept outside the local database (such as the chat) never shows the previous account's content.
 * Returns the function that stops listening.
 */
export function onAccountChange(listener: () => void) {
	accountChangeListeners.push(listener);
	return () => {
		accountChangeListeners = accountChangeListeners.filter((other) => other !== listener);
	};
}

/** Loads waiting for an account, and the account the last load was handed. */
const waiting: Array<(owner: string | null) => void> = [];
let handedOwner: string | null | undefined;

/**
 * The account for a `load` to read for. It settles once the account is ready and never while a
 * dialog is waiting for the user (another account's unsynced data, a failed open, a blocked tab or
 * a logout), so the navigation just waits behind the dialog. `null` means there is no account.
 */
export function accountReady(depends: Depends): Promise<string | null> {
	dependOn(depends, accountKeys.owner);
	if (accountSession.ownerId !== undefined) {
		handedOwner = accountSession.ownerId;
		return Promise.resolve(accountSession.ownerId);
	}
	return new Promise((resolve) => waiting.push(resolve));
}

/**
 * Sets the account the app is showing, `undefined` while it isn't ready. Loads waiting for it
 * continue, and loads that already ran for another account run again.
 */
export function publishOwner(owner: string | null | undefined) {
	accountSession.ownerId = owner;
	if (owner === undefined) return;
	const stale = handedOwner !== undefined && handedOwner !== owner;
	handedOwner = owner;
	for (const resolve of waiting.splice(0)) resolve(owner);
	if (stale) {
		accountChangeListeners.forEach((listener) => listener());
		void invalidateOwner();
	}
}

/** Reruns every active `load` that reads the account. */
const invalidateOwner = () => invalidateKeys(accountKeys.owner);

const LOCK_NAME = 'myfit-active-tab';
const TAKE_OVER_KEY = 'myfit-take-over';
let claimed = false;

/** Runs the app in this tab, and never settles, so the lock stays held until the tab closes. */
function holdTab() {
	accountSession.tab = 'active';
	return new Promise<never>(() => {});
}

/** Whether this load comes from `useThisTab`. Reading it clears it, so a later reload doesn't take over. */
function takeOverRequested() {
	const requested = sessionStorage.getItem(TAKE_OVER_KEY) !== null;
	sessionStorage.removeItem(TAKE_OVER_KEY);
	return requested;
}

/**
 * Lets one tab at a time use the app, because every tab shares one login cookie and one local
 * database. A blocked tab reloads once the active tab closes, so it starts from a clean session.
 * Without Web Locks the tab is treated as active.
 */
export function claimTab() {
	if (!navigator.locks) {
		accountSession.tab = 'active';
		return;
	}
	// The layout can remount; a second claim would block this tab on its own lock.
	if (claimed) return;
	claimed = true;

	const claim = takeOverRequested()
		? navigator.locks.request(LOCK_NAME, { steal: true }, holdTab)
		: navigator.locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
				if (lock) return holdTab();
				accountSession.tab = 'blocked';
				await navigator.locks.request(LOCK_NAME, () => {
					window.location.reload();
					// Held until the reload, so no other waiting tab reloads too.
					return new Promise<never>(() => {});
				});
			});
	claim.catch((error: unknown) => {
		if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
		// Another tab took over. Reloading stops everything this tab runs, such as the sync worker,
		// and it comes back blocked.
		accountSession.tab = 'blocked';
		window.location.reload();
	});
}

/**
 * Moves the app from the active tab to this blocked one. The lock is taken after a reload, not
 * here: this tab starts from a clean session, and it never lets go of the lock once it has it,
 * which would hand the app straight back to the other tab.
 */
export function useThisTab() {
	sessionStorage.setItem(TAKE_OVER_KEY, '');
	window.location.reload();
}
