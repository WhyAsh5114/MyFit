import { expect, test } from '@playwright/test';

// Zod keeps one issue per invalid array element, so an uncapped body can exhaust the server's memory.
test('rejects oversized tRPC request bodies', async ({ request }) => {
	const response = await request.post('/trpc/workouts.create', {
		headers: { 'content-type': 'application/json' },
		data: Buffer.alloc(600 * 1024, ' ')
	});
	expect(response.status()).toBe(413);
});

test('passes normal tRPC request bodies through', async ({ request }) => {
	const response = await request.post('/trpc/workouts.create', {
		headers: { 'content-type': 'application/json' },
		data: {}
	});
	expect(response.status()).not.toBe(413);
});
