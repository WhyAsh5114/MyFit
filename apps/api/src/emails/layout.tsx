/** @jsxImportSource hono/jsx */
import { readFileSync } from 'node:fs';
import { raw } from 'hono/html';
import type { Child } from 'hono/jsx';

const APP_URL = 'https://myfit.fit';

export const EMAIL_LOGO_CID = 'myfit-logo';
export const EMAIL_LOGO_ATTACHMENT = {
	filename: 'icon.png',
	content: readFileSync(new URL('./icon.png', import.meta.url)).toString('base64'),
	contentType: 'image/png',
	contentId: EMAIL_LOGO_CID
};

export const EMAIL_FONT_SANS =
	"-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const EMAIL_FONT_MONO =
	"'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export const EMAIL_COLORS = {
	bg: '#ffffff',
	fg: '#0a0a0a',
	muted: '#666666',
	subtle: '#737373',
	border: '#e5e5e5',
	codeBg: '#f5f5f5',
	primary: '#3079ca'
} as const;

const DARK_MODE_CSS = `
:root {
	color-scheme: light dark;
	supported-color-schemes: light dark;
}
@media (prefers-color-scheme: dark) {
	.em-bg {
		background-color: #0f0f10 !important;
	}
	.em-fg {
		color: #fafafa !important;
	}
	.em-muted {
		color: #a1a1a1 !important;
	}
	.em-subtle {
		color: #8a8a8a !important;
	}
	.em-border {
		border-color: #2b2b2b !important;
	}
	.em-accent {
		color: #5a9ce6 !important;
	}
	.em-code-box {
		background-color: #1c1c1e !important;
		border-left-color: #5a9ce6 !important;
	}
	.em-link {
		color: #8a8a8a !important;
	}
}
`;

// Invisible filler keeps inbox preview snippets from pulling footer text after the preheader.
const PREHEADER_PADDING = '\u00A0\u200C'.repeat(40);

type EmailLayoutProps = {
	title: string;
	preheader: string;
	footerNote: string;
	children: Child;
};

/** Minimal editorial shell shared by transactional emails, with light and dark mode support. */
export function EmailLayout({ title, preheader, footerNote, children }: EmailLayoutProps) {
	return (
		<html lang="en">
			<head>
				<meta charset="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<meta name="color-scheme" content="light dark" />
				<meta name="supported-color-schemes" content="light dark" />
				<title>{title}</title>
				<style>{raw(DARK_MODE_CSS)}</style>
			</head>
			<body
				class="em-bg"
				style={`margin:0;padding:0;background-color:${EMAIL_COLORS.bg};font-family:${EMAIL_FONT_SANS};-webkit-font-smoothing:antialiased;`}
			>
				<div
					style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;"
					aria-hidden="true"
				>
					{preheader}
					{PREHEADER_PADDING}
				</div>
				<table
					role="presentation"
					class="em-bg"
					width="100%"
					cellpadding="0"
					cellspacing="0"
					border={0}
					style={`background-color:${EMAIL_COLORS.bg};`}
				>
					<tr>
						<td align="center" style="padding:36px 20px;">
							<table
								role="presentation"
								width="100%"
								cellpadding="0"
								cellspacing="0"
								border={0}
								style="max-width:460px;"
							>
								<tr>
									<td
										class="em-border"
										style={`padding:0 0 22px;border-bottom:1px solid ${EMAIL_COLORS.border};`}
									>
										<table role="presentation" cellpadding="0" cellspacing="0" border={0}>
											<tr>
												<td style="width:36px;height:36px;vertical-align:middle;">
													<img
														src={`cid:${EMAIL_LOGO_CID}`}
														width="36"
														height="36"
														alt=""
														style="display:block;border:0;width:36px;height:36px;"
													/>
												</td>
												<td
													class="em-fg"
													style={`padding-left:10px;font-size:24px;line-height:1;font-weight:700;letter-spacing:-0.025em;color:${EMAIL_COLORS.fg};vertical-align:middle;`}
												>
													MyFit
												</td>
											</tr>
										</table>
									</td>
								</tr>
								<tr>
									<td style="padding:28px 0 26px;">{children}</td>
								</tr>
								<tr>
									<td
										class="em-border em-subtle"
										style={`padding:18px 0 0;border-top:1px solid ${EMAIL_COLORS.border};font-size:12px;line-height:1.6;color:${EMAIL_COLORS.subtle};`}
									>
										{footerNote}
										<br />
										<a
											href={APP_URL}
											class="em-link"
											style={`font-family:${EMAIL_FONT_MONO};font-size:11px;color:${EMAIL_COLORS.subtle};text-decoration:none;`}
										>
											myfit.fit
										</a>
									</td>
								</tr>
							</table>
						</td>
					</tr>
				</table>
			</body>
		</html>
	);
}
