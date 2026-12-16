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
};

// Builds the sign-in system. Email and password sign-in is on. Anything we add later, such as
// roles, passkeys or extra fields, is added here once, so the site and the script both get it.
export function createAuth({ database, secret, baseURL, plugins = [] }: AuthSettings) {
	return betterAuth({
		database,
		secret,
		baseURL,
		emailAndPassword: { enabled: true },
		plugins
	});
}
