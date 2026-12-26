// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Row } from '@myfit/shared/client';

declare global {
	/** The OTA channel this build belongs to, set by `vite.config.ts` from `scripts/ota-channel.js`. */
	const __OTA_CHANNEL__: string;

	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			/** The account the local database belongs to, from the `(app)` layout. */
			ownerId?: string | null;
			user?: Row<'User'> | null;
			/** The page fills the screen, without the menu and breadcrumbs. */
			fullScreen?: boolean;
		}
		interface PageState {
			/** The drawer or sheet open on this history entry (`lib/hooks/history-overlay.svelte.ts`). */
			overlay?: string;
			/** How many steps of onboarding lie behind this one in the history. */
			onboardingDepth?: number;
		}
		// interface Platform {}
	}
}

export {};
