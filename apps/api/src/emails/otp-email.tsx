/** @jsxImportSource hono/jsx */
import { EMAIL_COLORS, EMAIL_FONT_MONO, EMAIL_LOGO_ATTACHMENT, EmailLayout } from './layout.js';

const OTP_EXPIRY_MINUTES = 5;

function OtpEmail({ otp }: { otp: string }) {
	return (
		<EmailLayout
			title={`${otp} is your MyFit sign-in code`}
			preheader={`Enter ${otp} in MyFit to finish signing in. Expires in ${OTP_EXPIRY_MINUTES} minutes.`}
			footerNote="If you didn't request this code, you can ignore this email."
		>
			<p
				class="em-accent"
				style={`margin:0 0 6px;font-family:${EMAIL_FONT_MONO};font-size:11px;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:${EMAIL_COLORS.primary};`}
			>
				Sign-in verification
			</p>
			<h1
				class="em-fg"
				style={`margin:0 0 12px;font-size:22px;line-height:1.25;font-weight:600;letter-spacing:-0.02em;color:${EMAIL_COLORS.fg};`}
			>
				Your code is {otp}
			</h1>
			<p
				class="em-muted"
				style={`margin:0 0 22px;font-size:14px;line-height:1.6;color:${EMAIL_COLORS.muted};`}
			>
				Enter this 6-digit code in MyFit to finish signing in. The code stays valid for{' '}
				{OTP_EXPIRY_MINUTES} minutes and can only be used once.
			</p>
			<table
				role="presentation"
				class="em-code-box"
				cellpadding="0"
				cellspacing="0"
				border={0}
				style={`background-color:${EMAIL_COLORS.codeBg};border-left:3px solid ${EMAIL_COLORS.primary};border-radius:0 6px 6px 0;`}
			>
				<tr>
					<td
						class="em-fg"
						style={`padding:14px 22px;font-family:${EMAIL_FONT_MONO};font-size:28px;line-height:1;font-weight:600;letter-spacing:0.2em;color:${EMAIL_COLORS.fg};`}
					>
						{otp}
					</td>
				</tr>
			</table>
		</EmailLayout>
	);
}

/** Renders the subject, HTML body, and plain-text fallback for a sign-in OTP email. */
export function renderOTPEmail(otp: string) {
	const subject = `${otp} is your MyFit sign-in code`;
	const html = `<!doctype html>${(<OtpEmail otp={otp} />).toString()}`;
	const text = [
		'MyFit sign-in verification',
		'',
		`Your verification code is: ${otp}`,
		'',
		`Enter this 6-digit code in MyFit to finish signing in. The code stays valid for ${OTP_EXPIRY_MINUTES} minutes and can only be used once.`,
		'',
		"If you didn't request this code, you can ignore this email.",
		'',
		'https://myfit.fit'
	].join('\n');

	return { subject, html, text, attachments: [EMAIL_LOGO_ATTACHMENT] };
}
