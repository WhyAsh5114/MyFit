# Known quirks

Behaviour that looks like a bug and has already been looked into. Check here before you investigate or "fix" one. Add an entry when you spend time on something surprising that the code can't explain by itself, and delete it when it stops being true.

Each entry says what you see, what is known, and what to do.

## Steps are read with `limit: 1`

**You see:** `useStepsByDate` (`lib/features/capacitor-health/queries/get-steps-by-date.ts`) asks the Health plugin for one step sample, and the diary uses its value as the day's total. From the code, that looks like an undercount.

**What is known:** the owner tested it on a device and the count matches the health app. The plugin does return a single record, not a sum, so this relies on the health app writing the day's steps as one record.

**Do:** leave it alone, and don't report it as a bug. If a user's count is wrong, find out which phone and health app they use first. `Health.queryAggregated` sums a day and is the likely fix.

## Login deletes unsynced data before the new email is verified

**You see:** choosing "Discard and continue" on the login page (`login-form.svelte`) empties the local database, and only then sends the code. If the code never arrives, or the email was mistyped, the other account's unsynced changes are already gone.

**What is known:** the owner accepted this (2026-12-25). It happens only when another account has unsynced changes on the device, and the dialog warns about it before anything is deleted.

**Do:** leave it alone, and don't report it as a bug.

## `push apply failed` in the e2e and screenshot logs

**You see:** the API prints `push apply failed for event …`, with `duplicate key value violates unique constraint` on `Changelog_outboxEventId_key` or on a primary key such as `ChatMessage_pkey`, while the tests pass.

**What is known:** the message comes from `@prisma-idb/sync-server-sql`. When the same outbox event is pushed twice at once, both can pass the "already applied" check, and the second one fails: a create on the record's primary key, an update or delete on the changelog's event id. The library logs the error first, then finds that the event was applied and returns success. No data is lost.

**Do:** ignore it when the constraint is one of those and the tests pass. Investigate any other constraint (such as a foreign key), or an event the client reports as failed or stalled.

## A reload loses what `snapshot` captured

**You see:** a value kept with SvelteKit's `snapshot` comes back after Back, but not after a reload, although Kit's docs say it does.

**What is known:** in `@sveltejs/kit` 3.1.0, an app without SSR starts with a navigation that replaces the current history entry, and replacing an entry deletes its snapshot before it is restored (`client.js`, `delete_navigation_snapshot`).

**Do:** use `snapshot` only for Back and Forward. Save anything that has to survive a reload. Delete this entry when a Kit update fixes it.
