import { SvelteKitAuth } from '@auth/sveltekit';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { PrismaClient } from '@prisma/client';
import github from '@auth/sveltekit/providers/github';
import google from '@auth/sveltekit/providers/google';
import { createContext } from '$lib/trpc/context';
import { router } from '$lib/trpc/router';
import { createTRPCHandle } from 'trpc-sveltekit';
import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

const prisma = new PrismaClient();

const { handle: authHandle } = SvelteKitAuth({
	adapter: PrismaAdapter(prisma),
	basePath: '/auth',
	providers: [google, github],
	trustHost: true,
	callbacks: {
		session({ session, user }) {
			session.userId = user.id;
			return session;
		}
	}
});

const trpcHandle = createTRPCHandle({
	router,
	createContext,
	onError: ({ type, path, error }) =>
		console.error(`Encountered error while trying to process ${type} @ ${path}:`, error)
});

// Zod keeps one issue per invalid array element, so a few MB of junk can use about 1 GB of memory
// (GHSA-mrhx-c7xc-m3w5). Real payloads, including large mesocycles, are far smaller than this.
const MAX_TRPC_BODY_BYTES = 512 * 1024;

const bodyLimitHandle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/trpc/') && event.request.body) {
		// Read a copy: Content-Length can be missing, and tRPC still needs the original.
		const { byteLength } = await event.request.clone().arrayBuffer();
		if (byteLength > MAX_TRPC_BODY_BYTES) return new Response('Request body too large', { status: 413 });
	}
	return resolve(event);
};

export const handle = sequence(bodyLimitHandle, authHandle, trpcHandle);
