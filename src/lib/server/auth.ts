// The sign-in system (Better Auth) as the site uses it, storing accounts in Neon. Server code only:
// it holds the secret that signs sign-in cookies.
import { dev } from '$app/env';
import {
	BETTER_AUTH_SECRET,
	BETTER_AUTH_URL,
	DATABASE_URL,
	ACCOUNTS_ENABLED
} from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth } from '#lib/server/auth-config.ts';
import { getPool } from '#lib/server/db.ts';

// Are accounts switched on? They need the database and the secret to be set. On the live site they
// also need ACCOUNTS_ENABLED=true and the site's address, so accounts can't open by accident. On a
// laptop (`pnpm run dev`) the settings are enough. Pages and hooks check this first, so a laptop
// with no database settings still shows the rest of the site.
export function accountsReady(): boolean {
	if (!DATABASE_URL || !BETTER_AUTH_SECRET) return false;
	return dev || (ACCOUNTS_ENABLED === 'true' && Boolean(BETTER_AUTH_URL));
}

// Builds the sign-in system with the site's settings. The cookie plugin lets sign-in code set
// cookies through SvelteKit.
function makeAuth() {
	if (!BETTER_AUTH_SECRET) throw new Error('BETTER_AUTH_SECRET is not set');
	return createAuth({
		database: getPool(),
		secret: BETTER_AUTH_SECRET,
		baseURL: BETTER_AUTH_URL ?? 'http://localhost:5173',
		plugins: [sveltekitCookies(getRequestEvent)]
	});
}

// We build it the first time it is needed, not when the file loads. That way a missing setting
// can't break the site's build, only the pages that really use sign-in.
let auth: ReturnType<typeof makeAuth> | undefined;

export function getAuth() {
	auth ??= makeAuth();
	return auth;
}
