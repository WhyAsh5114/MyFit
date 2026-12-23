import type { HandleClientError } from '@sveltejs/kit/hooks';
import { Capacitor } from '@capacitor/core';
import { dev } from '$app/env';
import { registerServiceWorker } from '#lib/services/service-worker.svelte.js';
import posthog from 'posthog-js';
import { mount } from 'svelte';
import AccountRoot from '#lib/components/account/account-root.svelte';
import { startAnalytics } from '#lib/services/analytics.js';
import { claimTab } from '#lib/services/account/account-session.svelte.js';
import { startNative } from '#lib/services/native.svelte.js';
import './routes/layout.css';

export async function init() {
	// Before the account root, which identifies the account to it.
	startAnalytics();

	// Before the first `load`, which waits for the account. The tab lock and the account's dialogs
	// can't live in the router's tree, because it renders only once those loads have finished.
	claimTab();
	mount(AccountRoot, { target: document.body });
	startNative();

	// The native apps bundle their files, so only the web build needs the worker to work offline.
	if (!dev && 'serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
		await registerServiceWorker();
	}
}

export const handleError: HandleClientError = ({ kind, error }) => {
	// App and framework errors such as a 404 are expected; only unknown errors are bugs.
	if (kind === 'unknown') posthog.captureException(error);
};
