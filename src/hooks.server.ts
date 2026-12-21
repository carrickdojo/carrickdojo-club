import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { accountsReady, getAuth } from '#lib/server/auth.ts';
import { describeDbError } from '#lib/server/db.ts';

// Runs on the server for every request, before the page is built. This is where we find out who
// is signed in (email accounts) and stop personal pages being cached.
export const handle: Handle = async ({ event, resolve }) => {
	// Email accounts (Better Auth). Only when accounts are on, and never while the site is being
	// built, because a build has no signed-in visitor and must not need the database.
	const accounts = !building && accountsReady();
	const path = event.url.pathname;

	// The pages that only make sense with accounts: everything in the (member) folder, the sign-in,
	// forgotten-password and reset pages, the check for who is signed in, and the small account calls the pages make (celebrations, pinned achievements, terminal badges). We go by the route's name, not its
	// address, so a new page in (member) is covered without being added to a list here.
	const routeId = event.route.id ?? '';
	const accountRoute =
		routeId.startsWith('/(member)') ||
		routeId === '/(public)/signin' ||
		routeId === '/(public)/forgot-password' ||
		routeId === '/(public)/reset-password' ||
		routeId === '/api/session' ||
		routeId === '/api/celebrate' ||
		routeId === '/api/achievement-pin' ||
		routeId === '/api/terminal-badges';

	// While accounts are off, these pages don't exist, so nobody can open them or send them a form
	if (!accounts && accountRoute) error(404, 'Not found');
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
				console.error('Account check failed:', describeDbError(err));
			}
		}
	}

	// Build the page or file that was asked for. Requests to /api/auth/... go to Better Auth.
	const response = accounts
		? await svelteKitHandler({ auth: getAuth(), event, resolve, building })
		: await resolve(event);

	// Never cache anything personal: a cached page could show one child's sign-in to another
	// (except an avatar's picture, which never changes: its own `private` setting lets the browser
	// keep it, and it is only ever sent to someone allowed to see it)
	const avatarPicture = routeId === '/(member)/avatars/[file]' && response.status === 200;
	if (!avatarPicture && (event.locals.user || accountRoute || path.startsWith('/api/auth'))) {
		response.headers.set('Cache-Control', 'private, no-store');
	}

	return response;
};
