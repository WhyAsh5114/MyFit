import { describe, expect, it } from 'vitest';
import { renderOTPEmail } from '../../src/emails/otp-email.js';

describe('renderOTPEmail', () => {
	it('puts the code in the subject, html, and plain-text body', () => {
		const email = renderOTPEmail('482916');

		expect(email.subject).toBe('482916 is your MyFit sign-in code');
		expect(email.html.startsWith('<!doctype html>')).toBe(true);
		expect(email.html).toContain('482916');
		expect(email.html).toContain('src="cid:myfit-logo"');
		expect(email.html).toContain('@media (prefers-color-scheme: dark)');
		expect(email.text).toContain('Your verification code is: 482916');
		expect(email.text).toContain('5 minutes');
		expect(email.attachments).toHaveLength(1);
		expect(email.attachments[0]).toMatchObject({
			filename: 'icon.png',
			contentType: 'image/png',
			contentId: 'myfit-logo'
		});
		// Base64-encoded PNG magic bytes (89 50 4E 47 → iVBORw)
		expect(Buffer.from(email.attachments[0].content, 'base64').subarray(0, 4)).toEqual(
			Buffer.from([0x89, 0x50, 0x4e, 0x47])
		);
	});

	it('escapes HTML in the rendered markup without escaping dark-mode CSS', () => {
		const email = renderOTPEmail('<script>alert(1)</script>');

		expect(email.html).not.toContain('<script>alert(1)</script>');
		expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
		expect(email.html).toContain('<style>');
		expect(email.html).toContain('.em-code-box {');
	});
});
