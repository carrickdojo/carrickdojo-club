// The settings for our sign-in system (Better Auth) in one place. The site uses this file, and so
// does the script that makes the database tables (scripts/auth-migrate.mjs), so the two can never
// disagree about what the tables look like. That is why it imports nothing from SvelteKit: a plain
// Node script can't use `$app/...` imports.
import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import type { Pool } from 'pg';

// What the sign-in system needs from whoever builds it
export type AuthSettings = {
	// Where accounts are stored: a connection to the Neon database
	database: Pool;
	// A long random secret that signs the sign-in cookie, so nobody can make a fake one
	secret: string;
	// The address the site runs at, such as https://club.carrickdojo.com
	baseURL: string;
	// Extra features to switch on. The site adds the one that sets cookies in SvelteKit.
	plugins?: BetterAuthPlugin[];
	// Sign-up is closed by default: nobody can make an account through the site or the web address
	// /api/auth/sign-up/email. Only the script that makes accounts (scripts/accounts-create.mjs)
	// turns this on, for its own run.
	allowSignUp?: boolean;
	// Sends the "reset your password" email. Without it, reset is off. The site gives one, and the
	// scripts that only make tables or accounts don't need to.
	sendResetPassword?: (data: {
		user: { name: string; email: string };
		url: string;
	}) => Promise<void>;
};

// Builds the sign-in system. Email and password sign-in is on. Anything we add later, such as
// roles, passkeys or extra fields, is added here once, so the site and the script both get it.
export function createAuth({
	database,
	secret,
	baseURL,
	plugins = [],
	sendResetPassword,
	allowSignUp = false
}: AuthSettings) {
	return betterAuth({
		database,
		secret,
		baseURL,
		emailAndPassword: {
			enabled: true,
			disableSignUp: !allowSignUp,
			sendResetPassword,
			// The link works for one hour, and only once
			resetPasswordTokenExpiresIn: 60 * 60,
			// A reset signs the person out everywhere else, in case someone else had got in
			revokeSessionsOnPasswordReset: true
		},
		// Asking for reset emails is limited, so nobody can fill an inbox with them (3 in 10 minutes)
		rateLimit: { customRules: { '/request-password-reset': { window: 600, max: 3 } } },
		// Keep the sign-in check in a second cookie for 5 minutes, so most requests don't ask the
		// database who this is. "jwe" scrambles it, so the name and email in it can't be read. Signing
		// out clears it. A sign-in ended somewhere else (sign out everywhere, a password reset)
		// can still work in an open browser for up to 5 minutes.
		session: { cookieCache: { enabled: true, maxAge: 5 * 60, strategy: 'jwe' } },
		plugins
	});
}
