import posthog from 'posthog-js';
import { PUBLIC_POSTHOG_HOST, PUBLIC_POSTHOG_KEY } from '$app/env/public';

/** URL parameters that can hold what the user typed: a food search, or a page to return to with one. */
const PRIVATE_URL_PARAMS = ['search', 'redirect', 'callbackUrl'];

/** Attributes that repeat text from the screen, such as "Remove Greek yogurt" on a button. */
const TEXT_ATTRIBUTES = [
	'alt',
	'aria-description',
	'aria-label',
	'aria-placeholder',
	'aria-roledescription',
	'aria-valuetext',
	'data-label',
	'data-value',
	'placeholder',
	'title',
	'value'
];

const withoutQuery = (url: string) => url.split('?', 1)[0];

function maskAttribute(name: string, value: string) {
	if (TEXT_ATTRIBUTES.includes(name)) return '*';
	if (name === 'href') return withoutQuery(value);
	return value;
}

/**
 * Starts PostHog. It may learn what people do, never what they eat, type or ask: events carry no
 * content, and replays keep the layout but hide all text and the user's photos. Everything is
 * hidden by default, so a new screen needs no masking of its own.
 */
export function startAnalytics() {
	posthog.init(PUBLIC_POSTHOG_KEY, {
		api_host: 'https://t.myfit.fit',
		ui_host: PUBLIC_POSTHOG_HOST,
		defaults: '2026-01-30',
		capture_exceptions: true,
		mask_all_text: true,
		autocapture: { element_attribute_ignorelist: [...TEXT_ATTRIBUTES, 'href'] },
		mask_personal_data_properties: true,
		custom_personal_data_properties: PRIVATE_URL_PARAMS,
		session_recording: {
			maskAllInputs: true,
			maskTextSelector: '*',
			maskAttributeFn: maskAttribute,
			// A photo the user took or attached is a blob or data URL; the app's own images are files.
			blockSelector: 'img[src^="blob:"], img[src^="data:"]',
			// Also masks the page URLs in a replay, which the recorder passes through here.
			maskCapturedNetworkRequestFn: (request) => ({
				...request,
				name: request.name && withoutQuery(request.name),
				requestBody: undefined,
				responseBody: undefined
			})
		}
	});
}

/**
 * Links this browser's events to an account, so one person counts once across devices and sessions.
 * Only the id is sent; look the person up in our own database when you need to know who it is.
 */
export function identifyAccount(userId: string) {
	posthog.identify(userId);
}
