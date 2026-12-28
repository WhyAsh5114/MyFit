# Accounts and sessions

The device holds one local account at a time. Before any page reads data, the app must decide which account that is, and some of those decisions need the user (another account's unsynced data, a failed open, a logout). This page explains how the app makes that decision without a page ever showing the wrong account's data.

## Why the account root lives outside the router

SvelteKit renders a page only after its `load`s finish, and every `load` waits for the account. So the dialogs that decide the account can't live inside a page: they would never render. The account root (`#lib/components/account/account-root.svelte`) is mounted on `document.body` instead, outside the router's tree. It also owns the theme (`ModeWatcher`) and the toasts (`Toaster`).

## The flow

1. The root `+layout.svelte` wraps the tree in `<QueryClientProvider>`.
2. `hooks.client.ts` `init` claims the single-tab lock (`claimTab` in `#lib/services/account/account-session.svelte.ts`) and mounts the account root, before the first `load`. It starts PostHog before both, because the account root identifies the account to it ([Analytics](analytics.md)).
3. The account root keeps one local account. It checks the local database against the better-auth session, asks before replacing another account's unsynced data, starts the sync worker for a signed-in account, and publishes the result with `publishOwner`. An expired session keeps the stored account working offline. A session check that takes longer than three seconds counts as offline until it answers, so a server that hangs can't keep the app closed. The answer then starts the sync without reopening the page, which would lose anything typed into it. Without a stored account there is nothing to open, so the app keeps waiting.
4. `(app)/+layout.ts` waits with `accountReady(depends)`. It settles with the account (a user id, or `null` for none) and never while a dialog is waiting, so a navigation waits behind the dialog. It returns the `ownerId` and the local user, which `getCurrentUser()` reads. When the account changes, `publishOwner` reruns the `load`s that read the old one.
5. `(app)/(protected)/+layout.ts` redirects to `/login?redirect=…` when there is no account, and returns `ownerId: string`. Only pages that read no user data live outside this group, in `(app)`: the legal pages and the docs. Keeping the docs there means a shared link to a docs section (`#…`) works signed out: the redirect can't keep a hash, because SvelteKit doesn't let a `load` read `url.hash`.
6. `/login/+page.ts` waits for the better-auth session store and redirects signed-in visitors before the login page renders. It checks the session store rather than `accountReady` so an expired session (a stored local account with no active cookie) and `logout()` can still open `/login`.
7. `(app)/+layout.svelte` renders pages only while `data.ownerId` is the account on screen, so a switch never leaves the other account's data in the DOM.

## One tab at a time

All tabs share one login cookie and one local database, so only the tab that holds the Web Lock runs the app. Another tab shows a dialog and waits. It reloads into the app when the active tab closes.

**Use here** moves the app without closing the other tab. The blocked tab reloads and steals the lock as it starts. The tab that lost the lock reloads too, which stops its sync worker, and comes back blocked. Its unsaved form input is lost; saved edits are in the shared database. Stealing also works when the other tab is a background tab that the phone has frozen, where asking it to let go would not.

The new tab must keep the lock once it has it. If it reloaded after taking the lock, the other tab would get the lock back and the two would swap forever.

## Logging out

`logout()` in `#lib/services/account/logout.ts` saves queued edits, signs out, and then deletes the local database. If nothing is syncing yet, because the session check hasn't answered, it waits for the session and starts the sync itself. If a step fails, it keeps the account and offers retry, cancel or discard.

After a sign-in or sign-out, wait for the session store with `settleSession()` before navigating. The store lags behind the request, and the account is ready only once the store has caught up.

## Backing up the data

**Save backup** (`#lib/services/account/backup.ts`) writes every local table to one JSON file. The app can't read it back in. It has no chat photos, because those are only on the server.

## Deleting the account

**Delete account** in Settings deletes everything at once, on the server and then on the device. There is no waiting period: the dialog says it can't be undone, and **Save backup** above it gives the user a copy first.

1. `deleteAccount()` in `#lib/services/account/delete-account.ts` checks that the session belongs to the account on screen, because the server deletes the account of the session. After an expired session, the user must log in first.
2. Better Auth's `delete-user` endpoint calls `deleteUserData` (`apps/api/src/features/auth/delete-user-data.ts`). It deletes the chat photos, then the user's rows and the user in one transaction, which also ends every session. The transaction locks the user first, because a sync from this or another device can be saving at the same moment. If the photos can't be deleted, nothing else is, so the user can try again.
3. The app logs out without saving, which deletes the local database. Another device that was signed in keeps its local copy until its user logs out there; it can no longer sync.

`session.freshAge` is `0` so that this works in an old session. PostHog keeps its events, under an account id that no longer leads to anyone.
