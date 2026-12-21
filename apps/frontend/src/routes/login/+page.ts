import { redirect } from '@sveltejs/kit';
import { authClient } from '#lib/clients/auth-client.js';
import { localRedirect } from '#lib/services/account/redirect.js';
import type { PageLoad } from './$types';

export const prerender = false;
export const ssr = false;
export const csr = true;

/** Waits for the auth session store to finish its initial check. */
async function sessionReady() {
	const session = authClient.useSession();
	const current = session.get();
	if (!current.isPending) return current;

	const ready = Promise.withResolvers<typeof current>();
	const unsubscribe = session.subscribe((value) => {
		if (!value.isPending) ready.resolve(value);
	});
	try {
		return await ready.promise;
	} finally {
		unsubscribe();
	}
}

/**
 * Redirects already signed-in visitors before the login page renders, so clicking "Open app"
 * never flashes the form. Checks the auth session rather than `accountReady` so an expired
 * session (local account, no cookie) and `logout()` can still open `/login`.
 */
export const load: PageLoad = async ({ url }) => {
	const session = await sessionReady();
	if (session.data?.user) {
		const back = url.searchParams.get('redirect') ?? url.searchParams.get('callbackUrl');
		redirect(307, localRedirect(back, url.origin));
	}
};
