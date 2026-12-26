import { Resend } from 'resend';
import { env } from '#lib/env.js';
import { renderOTPEmail } from './emails/otp-email.js';

/** `null` without a key: the client throws when it is built without one. */
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/** Emails a sign-in code. Throws when the mail provider didn't take it. */
export async function sendOTPEmail(to: string, otp: string) {
	if (!resend) throw new Error('RESEND_API_KEY is not set');
	const { subject, html, text, attachments } = renderOTPEmail(otp);
	// Resend returns a refusal instead of throwing it.
	const { error } = await resend.emails.send({
		from: 'MyFit <auth@login.myfit.fit>',
		to,
		subject,
		html,
		text,
		attachments
	});
	if (error) throw new Error(`Resend refused the email: ${error.message}`);
}
