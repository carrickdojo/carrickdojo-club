import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { accountsReady, getAuth } from '#lib/server/auth.ts';
import { SIGNIN_COOKIE, cookieOptions } from '#lib/server/signin.ts';

// Runs on the server for every request, before the page is built. This is where we read the
// sign-in cookie, keep a signed-in child's session alive, and stop personal pages being cached.
export const handle: Handle = async ({ event, resolve }) => {
	// The sign-in cookie holds the token from the polling plugin. `locals` lets pages and server
	// code read it later in the same request.
	const token = event.cookies.get(SIGNIN_COOKIE);
	event.locals.token = token;

	// Each visit restarts the 10-minute idle timer
	if (token) event.cookies.set(SIGNIN_COOKIE, token, cookieOptions());

	// Email accounts (Better Auth). Only when accounts are on, and never while the site is being
	// built, because a build has no signed-in visitor and must not need the database.
	const accounts = !building && accountsReady();
	const path = event.url.pathname;

	// While accounts are off, the account pages don't exist, so nobody can open them or send them a form
	if (!accounts && (path === '/account' || path.startsWith('/account/'))) error(404, 'Not found');
	if (accounts) {
		// Only ask the database who this is when the visitor has a sign-in cookie. Most visitors
		// don't, so the rest of the site stays as fast as before. The name ends the same way with or
		// without the `__Secure-` prefix that browsers need on https.
		const hasCookie = event.cookies
			.getAll()
			.some((cookie) => cookie.name.endsWith('better-auth.session_token'));
		if (hasCookie) {
			try {
				const session = await getAuth().api.getSession({ headers: event.request.headers });
				if (session) {
					const { id, name, email } = session.user;
					event.locals.user = { id, name, email };
				}
			} catch (err) {
				// If the database can't be reached, carry on as if signed out. Never log the account.
				console.error('Account check failed:', err instanceof Error ? err.message : 'unknown');
			}
		}
	}

	// Build the page or file that was asked for. Requests to /api/auth/... go to Better Auth.
	const response = accounts
		? await svelteKitHandler({ auth: getAuth(), event, resolve, building })
		: await resolve(event);

	// Never cache anything personal: a cached page could show one child's sign-in to another
	if (
		token ||
		event.locals.user ||
		path.startsWith('/polls') ||
		path.startsWith('/signin') ||
		path.startsWith('/account') ||
		path.startsWith('/api/auth')
	) {
		response.headers.set('Cache-Control', 'private, no-store');
	}

	return response;
};
