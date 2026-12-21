import { describe, expect, it } from 'vitest';
import { renderOTPEmail } from '../../src/emails/otp-email.js';

describe('renderOTPEmail', () => {
	it('puts the code in the subject, html, and plain-text body', () => {
		const email = renderOTPEmail('482916');

		expect(email.subject).toBe('482916 is your MyFit sign-in code');
		expect(email.html.startsWith('<!doctype html>')).toBe(true);
		expect(email.html).toContain('482916');
		expect(email.html).toContain('https://myfit.fit/icon.png');
		expect(email.html).toContain('@media (prefers-color-scheme: dark)');
		expect(email.text).toContain('Your verification code is: 482916');
		expect(email.text).toContain('5 minutes');
	});

	it('escapes HTML in the rendered markup without escaping dark-mode CSS', () => {
		const email = renderOTPEmail('<script>alert(1)</script>');

		expect(email.html).not.toContain('<script>alert(1)</script>');
		expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
		expect(email.html).toContain('<style>');
		expect(email.html).toContain('.em-code-box {');
	});
});
