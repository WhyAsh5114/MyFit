import { getLocale } from '#lib/paraglide/runtime.js';
import { privacyPolicy } from '../policy.js';
import type { RequestHandler } from './$types';

export const prerender = true;

/**
 * The policy as one HTML file that needs no JavaScript. Health Connect on Android opens the copy
 * bundled in the app (`health_connect_privacy_policy_url` in `strings.xml`) in a web view that runs
 * no scripts, where the normal page is blank. That view can't open links, so only their text stays.
 */
export const GET: RequestHandler = () => {
	const { title, summary, html } = privacyPolicy();
	const text = html.replace(/<\/?a\b[^>]*>/g, '');
	return new Response(
		`<!doctype html>
<html lang="${getLocale()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title}</title>
<style>
body {
	margin: 0 auto;
	max-width: 40rem;
	padding: calc(env(safe-area-inset-top) + 1rem) 1rem calc(env(safe-area-inset-bottom) + 1rem);
	font: 1rem/1.6 system-ui, sans-serif;
	overflow-wrap: break-word;
}
h1, h2 { line-height: 1.25; }
table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
th, td { padding: 0.5rem 0.5rem 0.5rem 0; border-bottom: 1px solid; text-align: start; vertical-align: top; }
</style>
</head>
<body>
<h1>${title}</h1>
<p>${summary}</p>
${text}</body>
</html>
`,
		{ headers: { 'content-type': 'text/html; charset=utf-8' } }
	);
};
