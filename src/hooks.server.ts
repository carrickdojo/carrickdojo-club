import type { Handle } from '@sveltejs/kit/hooks';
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

	// Build the page or file that was asked for
	const response = await resolve(event);

	// Never cache anything personal: a cached page could show one child's sign-in to another
	const path = event.url.pathname;
	if (token || path.startsWith('/polls') || path.startsWith('/signin')) {
		response.headers.set('Cache-Control', 'private, no-store');
	}

	return response;
};
