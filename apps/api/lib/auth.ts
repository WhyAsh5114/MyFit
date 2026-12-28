import { betterAuth } from 'better-auth';
import { pool } from './pool.js';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { anonymous, emailOTP } from 'better-auth/plugins';
import { deleteUserData } from '#src/features/auth/delete-user-data.js';
import { sendOTPEmail } from '#src/mailer.js';
import { env } from './env.js';

/**
 * Requests whose sign-in code could not be emailed. better-auth logs what `sendVerificationOTP`
 * throws and still answers that the code was sent, so the `after` hook below reports the failure.
 */
const unsentCodes = new WeakSet<Request>();

export const auth = betterAuth({
	// better-auth's tables (user/session/account/verification) are defined in
	// packages/shared/src/schema.prisma with the exact names and columns it expects.
	database: pool,
	trustedOrigins: env.TRUSTED_ORIGINS,
	user: { deleteUser: { enabled: true, beforeDelete: deleteUserData } },
	// Deleting the account works however long ago the user signed in. By default Better Auth asks for
	// a new sign-in after a day.
	session: { freshAge: 0 },
	plugins: [
		anonymous(),
		emailOTP({
			async sendVerificationOTP({ email, otp, type }, ctx) {
				if (type !== 'sign-in') return;
				try {
					await sendOTPEmail(email, otp);
				} catch (error) {
					if (ctx?.request) unsentCodes.add(ctx.request);
					throw error;
				}
			}
		})
	],
	hooks: {
		after: createAuthMiddleware(async (ctx) => {
			if (ctx.request && unsentCodes.has(ctx.request))
				throw new APIError('BAD_GATEWAY', { message: 'The sign-in code could not be sent' });
		})
	},
	advanced: {
		defaultCookieAttributes: {
			sameSite: 'none',
			secure: true,
			partitioned: true
		}
	}
});
