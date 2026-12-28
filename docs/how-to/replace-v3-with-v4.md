# Replace v3 with v4

Use this once, to make `v4-turborepo` the `main` branch and move the site from `v4.myfit.fit` to `myfit.fit`. Today `main` is v3 and serves `myfit.fit`. Work from top to bottom: each section assumes the ones above it.

These commands find the mentions to change:

```bash
git grep -nIi -e 'v4\.myfit\.fit' -e 'v4-turborepo' -- . ':!docs/how-to/replace-v3-with-v4.md'
git grep -nIiE '\bv4\b|beta' -- apps/frontend/messages/en.json README.md
```

## What people keep and lose

Browser storage belongs to one origin, so nothing stored at `v4.myfit.fit` follows a person to `myfit.fit`.

| On `v4.myfit.fit`                                    | On `myfit.fit`                                                                                                 |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Synced data                                          | Comes back from the server after login                                                                         |
| Login                                                | Should carry over: the session cookie belongs to `api.myfit.fit` (`apps/api/lib/auth.ts`). Verify it (Check)   |
| Changes not yet synced                               | Stay on `v4.myfit.fit`. They sync only while that site runs, its origin is trusted and the person is logged in |
| Installed web app                                    | Keeps opening `v4.myfit.fit`. The person installs again from `myfit.fit`. On iOS they also log in again        |
| Theme, chat agreement, chosen camera, camera consent | Start again (`localStorage` and browser permissions)                                                           |
| Anonymous accounts                                   | None to lose: the server allows them, but the app never calls `signIn.anonymous`                               |

**A redirect alone strands people.** The service worker (`apps/frontend/src/service-worker/index.ts`) opens pages from its cache, so returning visitors never see the redirect. Browsers also reject a redirected worker script, so they never update. A browser without the worker follows the redirect and can no longer reach its unsynced changes.

**Installed native apps** bundle their files, so the web domain doesn't matter to them. There is no minimum native version ([Updates](../explanation/updates.md#ota-channels)), so assume old installs stay for good.

| Built into an installed app                                                                  | Keep answering                       |
| -------------------------------------------------------------------------------------------- | ------------------------------------ |
| `PUBLIC_API_URL` (`https://api.myfit.fit`): sync, login, chat, OTA checks and downloads      | Always. This move does not change it |
| `https://t.myfit.fit` (`lib/services/analytics.ts`)                                          | Always. This move does not change it |
| Origins `capacitor://localhost` (iOS) and `https://localhost` (Android, Capacitor's default) | Keep both in `TRUSTED_ORIGINS`       |

## Decide first

- [ ] **v3 users move to v4** (decided 2026-12-28: there will be a migration flow; it isn't designed or built). v3 is a workout tracker on CockroachDB, plus MongoDB, with GitHub and Google login (`origin/main`: `prisma/schema/schema.prisma`, `src/hooks.server.ts`, `.github/workflows/main-workflow.yml`). v4 is a nutrition tracker on PostgreSQL with email codes, and has no place for workouts. Choose what moves, how a v3 account is matched to a v4 one, and how long v3 stays reachable. Build and test the flow before the branch moves.
- [ ] **v4 users move to `myfit.fit`** (decided 2026-12-28: there will be a migration flow; it isn't designed or built). At `v4.myfit.fit` it has to sync what is unsynced before it sends anyone on, then help them install the web app again. Choose how long `v4.myfit.fit` keeps serving the app after that.
- [ ] **Beta.** The dashboard card (`dashboard.betaDescription`) says entries can be wiped. The terms and `home.footerMeta` also say beta or v4.
- [ ] **Licence.** `main` is AGPL-3.0 and `v4-turborepo` has a custom Business Source License (`LICENSE`). Confirm the change, and what the v3 branch keeps.
- [ ] **Files only v3 has.** Contributing, security and conduct docs, issue and PR templates, funding, Dependabot and the stale-question workflow are on `main` only: `git diff origin/main origin/v4-turborepo --stat -- .github`. Restore the ones you want.
- [ ] **Search engines.** v3 has a sitemap and a canonical link to `myfit.fit`. v4 has neither, and its `robots.txt` names no sitemap. v3 paths such as `/workouts` and `/changelog` don't exist in v4.
- [ ] **Version.** `apps/frontend/package.json` is `0.0.1` (Android `versionCode` 1). `main` releases are tagged `v3.x`.

## Outside the repo

The repository can't answer these. Look each one up before you start.

| Where                               | Find out or change                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| DNS                                 | Records and TTL for `myfit.fit`, `www` and `v4`. Keep the mail records and the `api`, `t` and `login` subdomains     |
| Vercel                              | Which branch deploys to `myfit.fit`, and what else it serves (`www`, previews)                                       |
| Dokploy                             | Which branch it deploys, `FRONTEND_DOMAIN`, `TRUSTED_ORIGINS`, and how Traefik gets certificates                     |
| GitHub settings                     | Branch protection, default branch, secrets (`OTA_API_URL` is also the build's `PUBLIC_API_URL`), repository website  |
| Google Play Console                 | Privacy policy and account-deletion URLs (planned as `https://v4.myfit.fit/privacy-policy`). Any existing v3 listing |
| App Store Connect                   | Privacy policy, support and marketing URLs                                                                           |
| PostHog and the `t.myfit.fit` proxy | Allowed origins and authorized URLs                                                                                  |
| Search Console                      | The `myfit.fit` property and its sitemap                                                                             |
| v3 services                         | CockroachDB, MongoDB, GitHub and Google OAuth apps: keep until the v3 data decision is done                          |
| Anywhere else                       | Links to `v4.myfit.fit`: Discord, social profiles, store descriptions                                                |

## Prepare

Nothing here changes what people see at `myfit.fit`.

- [ ] Back up the v3 databases and the v4 server's `postgres_data` and `seaweedfs_data` volumes.
- [ ] Add `https://myfit.fit` to the API's `TRUSTED_ORIGINS` and restart it. Keep `https://v4.myfit.fit`. Keep `capacitor://localhost` and `https://localhost` too. The live API allowed both on 2026-12-28, but `.env.compose.example` lists only the first, so don't copy the value from there.
- [ ] In `docker-compose.yml`, make the `myfit-frontend` router accept both `v4.myfit.fit` and `${FRONTEND_DOMAIN}`. It accepts one host today.
- [ ] Ship the flow for v4 users at `v4.myfit.fit`, ready to switch on after the move.
- [ ] Test the flow for v3 users on a copy of the v3 data, then tell them about it. Ask them to finish any workout in progress: v3 keeps it in the browser.
- [ ] Tell users about the privacy policy change, in the app or by email, before it ships.
- [ ] Lower the DNS TTL for `myfit.fit`.
- [ ] List open pull requests with `gh pr list`, and decide where each goes.

## Move the branch

Rename the branches on GitHub. It keeps both histories and needs no merge.

1. [ ] In Vercel, stop `main` from deploying, and keep the current v3 deployment live.
2. [ ] Tag the last v3 commit: `git fetch && git tag v3-final origin/main && git push origin v3-final`.
3. [ ] Change the protection on `main`. On 2026-12-28 it required `playwright_tests`, `lint`, `svelte_check` and `Vercel`, which v4 never reports. v4's checks are `Lint / Check / Test`, `End-to-end` and `Test`, and they run on push only.
4. [ ] Rename `main` to `v3`, then `v4-turborepo` to `main`. Make the new `main` the default branch.
5. [ ] Point Dokploy at `main`. Until then, pushes don't deploy.
6. [ ] In one commit on `main`:
   - `.github/workflows/frontend.yml` and `api.yml`: remove `refs/heads/v4-turborepo`.
   - `README.md`, under Contributing: name `main`.
   - `apps/frontend/src/routes/(app)/terms-of-service/content/en.md`: change `blob/v4-turborepo/LICENSE` to `blob/main/LICENSE`. Do this only now: before the rename, `main` holds the AGPL licence.
7. [ ] Tell contributors to fetch and switch their clones to `main`.

Don't recreate or keep a `v4-turborepo` branch. A push to one with the old workflow files still uploads OTA bundles to the live channel.

## Move the domain

The content changes come after DNS: until then, `myfit.fit/privacy-policy` is v3's policy.

1. [ ] Point the web records of `myfit.fit` at the v4 server. Set `FRONTEND_DOMAIN=myfit.fit` in Dokploy and redeploy.
2. [ ] Wait for the certificate, then run the checks below.
3. [ ] In one commit on `main`:
   - `.env.compose.example`: `FRONTEND_DOMAIN` and `TRUSTED_ORIGINS`.
   - `routes/(app)/privacy-policy/content/en.md`: both `v4.myfit.fit` mentions, including `/settings`, and the date.
   - `routes/(app)/terms-of-service/content/en.md`: `v4.myfit.fit` and the date.
   - What you decided about the beta texts and the sitemap.
4. [ ] Switch on both migration flows. The content changes reach installed apps over the air, except the copy of the privacy policy that Health Connect opens, which changes with the next store release ([Release the app](release.md)).
5. [ ] Change the URLs in the store consoles.

## Check

- [ ] `myfit.fit`, `/privacy-policy`, `/terms-of-service`, `/docs` and `/login` load, and show v4.
- [ ] A new email code arrives, login works, and an entry syncs to a second device.
- [ ] A browser logged in on `v4.myfit.fit` is logged in on `myfit.fit`, and its data appears.
- [ ] `v4.myfit.fit` still loads and syncs.
- [ ] A browser that used v3 gets v4. Both serve their worker as `/service-worker.js`, so v4's replaces v3's after the update prompt or once every tab closes. Until then, v3 can show its cached `/privacy-policy` and `/docs`.
- [ ] An installed v3 web app opens something usable. Its manifest has another `id` and name, so reinstalling may be the only clean fix.
- [ ] Installed iOS and Android apps log in, sync and take the new OTA bundle.
- [ ] The licence link in the terms opens, also from an app that hasn't updated.
- [ ] A push to `main` runs CI, uploads OTA and deploys.
- [ ] Analytics events arrive from `myfit.fit`.

## Go back

- **Branch:** rename `main` to `v4-turborepo` and `v3` to `main`. Restore the protection rules, and the Vercel and Dokploy branches.
- **Domain:** point DNS back at Vercel. `v4.myfit.fit` still runs, so leave its router and trusted origin alone.
- **Content:** revert the domain commit and push. OTA has no rollback; the push uploads a new bundle.
- **Visitors who got v4 at `myfit.fit`** keep its cached app until v3's worker takes over, after the update prompt or once every tab closes. What they logged and didn't sync stays in that browser, out of reach while v3 runs.

## Retire `v4.myfit.fit`

Do this after the period you chose, not on the day of the move. Changes still unsynced there become unreachable.

1. [ ] At `v4.myfit.fit/service-worker.js`, serve a worker that unregisters itself and reloads its tabs. Answer with status 200, not a redirect. Test it on a browser that has the app installed.
2. [ ] Redirect every other path to the same path on `myfit.fit`. Keep the redirect for as long as you own the domain: store listings and old emails can still link there.
3. [ ] Remove `https://v4.myfit.fit` from `TRUSTED_ORIGINS`.
4. [ ] Delete this page, its entry in `docs/README.md` and its two mentions in `AGENTS.md`.
