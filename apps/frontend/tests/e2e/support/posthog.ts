import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { BrowserContext, Request } from '@playwright/test';

const HOST = 'https://t.myfit.fit';
const DIST = path.dirname(createRequire(import.meta.url).resolve('posthog-js'));

export type AnalyticsEvent = {
	event: string;
	distinct_id?: string;
	properties: Record<string, unknown> & { distinct_id?: string };
};

/** The project settings that make the SDK collect the most: autocapture, heatmaps and replay. */
const PROJECT = {
	supportedCompression: ['gzip-js'],
	autocapture_opt_out: false,
	heatmaps: true,
	captureDeadClicks: true,
	capturePerformance: { network_timing: true, web_vitals: false },
	sessionRecording: {
		endpoint: '/s/',
		scriptConfig: { script: 'posthog-recorder' },
		networkPayloadCapture: { recordBody: true, recordHeaders: true }
	}
};

/** The recorder gzips parts of a replay into strings; this unpacks them so they can be searched. */
function unpack(value: unknown): unknown {
	if (typeof value === 'string' && value.startsWith('\u001f\u008b'))
		return unpack(JSON.parse(gunzipSync(Buffer.from(value, 'latin1')).toString()));
	if (Array.isArray(value)) return value.map(unpack);
	if (value && typeof value === 'object')
		return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, unpack(inner)]));
	return value;
}

function eventsIn(request: Request): AnalyticsEvent[] {
	const body = request.postDataBuffer();
	if (!body) return [];
	let json: string;
	if (body[0] === 0x1f && body[1] === 0x8b) json = gunzipSync(body).toString();
	else if (body.toString().startsWith('data='))
		json = Buffer.from(new URLSearchParams(body.toString()).get('data')!, 'base64').toString();
	else json = body.toString();
	const parsed = JSON.parse(json);
	const events = Array.isArray(parsed) ? parsed : (parsed.batch ?? [parsed]);
	return unpack(events) as AnalyticsEvent[];
}

/**
 * Stands in for PostHog and collects every event the page sends it, replays included. The SDK's
 * lazy scripts, such as the recorder, are the real ones from the installed package.
 */
export async function collectAnalytics(context: BrowserContext) {
	const events: AnalyticsEvent[] = [];
	// The SDK drops events from automated browsers.
	await context.addInitScript(() => {
		Object.defineProperty(navigator, 'webdriver', { get: () => false });
		Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
	});
	await context.route(`${HOST}/**`, async (route) => {
		const { pathname } = new URL(route.request().url());
		const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
		if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
		if (pathname.endsWith('/config.js')) {
			const config = JSON.stringify({ e2e: { config: PROJECT, siteApps: [] } });
			return route.fulfill({
				headers,
				contentType: 'text/javascript',
				body: `window._POSTHOG_REMOTE_CONFIG = ${config};`
			});
		}
		if (pathname.endsWith('.js'))
			return route.fulfill({
				headers,
				contentType: 'text/javascript',
				body: await readFile(path.join(DIST, path.basename(pathname)))
			});
		if (/^\/(e|s|i\/v0\/e)\/?$/.test(pathname)) events.push(...eventsIn(route.request()));
		return route.fulfill({ headers, json: {} });
	});
	return events;
}
