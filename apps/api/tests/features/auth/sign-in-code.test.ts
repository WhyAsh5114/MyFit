import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

const EMAIL = 'sign-in-code@example.com';

/** Stands in for Resend. Each test sets the status it answers with. */
let mail: Server;
let mailStatus: number;

beforeAll(async () => {
	mail = createServer((_req, res) => {
		const body = mailStatus === 200 ? { id: 'mail-1' } : { name: 'error', message: 'Refused' };
		res.writeHead(mailStatus, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
	});
	await new Promise<void>((resolve) => mail.listen(0, resolve));
});

afterAll(() => {
	mail.close();
});

beforeEach(() => {
	// The mailer reads its configuration when it loads, so each test loads it again.
	vi.resetModules();
	vi.stubEnv('RESEND_BASE_URL', `http://localhost:${(mail.address() as AddressInfo).port}`);
});

afterEach(async () => {
	vi.unstubAllEnvs();
	const { pool } = await import('#lib/pool.js');
	await pool.query('delete from verification where identifier like $1', [`%${EMAIL}`]);
	await pool.end();
});

/** Asks for a sign-in code, as the login page does. */
async function requestCode() {
	const { authRoutes } = await import('#src/features/auth/routes.js');
	return authRoutes.request('http://localhost:3000/api/auth/email-otp/send-verification-otp', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email: EMAIL, type: 'sign-in' })
	});
}

test('answers that the code was sent once the mail provider takes it', async () => {
	mailStatus = 200;
	expect((await requestCode()).status).toBe(200);
});

test('reports a failure when the mail provider refuses the code', async () => {
	mailStatus = 422;
	expect((await requestCode()).status).toBe(502);
});

test('starts without a mail key, and reports that the code could not be sent', async () => {
	vi.stubEnv('RESEND_API_KEY', '');
	mailStatus = 200;
	expect((await requestCode()).status).toBe(502);
});
