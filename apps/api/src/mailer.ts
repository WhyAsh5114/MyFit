import { Resend } from 'resend';
import { env } from '#lib/env.js';
import { renderOTPEmail } from './emails/otp-email.js';

const resend = new Resend(env.RESEND_API_KEY);

export function sendOTPEmail(to: string, otp: string) {
	const { subject, html, text, attachments } = renderOTPEmail(otp);
	return resend.emails.send({
		from: 'MyFit <auth@login.myfit.fit>',
		to,
		subject,
		html,
		text,
		attachments
	});
}
