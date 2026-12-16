// The account page: who is signed in, and a button to sign out. Only runs while accounts are on.
import { redirect } from '@sveltejs/kit';
import { getAuth } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

// Not signed in? Go to the sign-in page. Otherwise show the account.
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/account/signin');
	return { user: locals.user };
};

// The sign-out button sends a form here. Better Auth ends the session and clears the cookie.
export const actions = {
	signout: async ({ request }) => {
		await getAuth().api.signOut({ headers: request.headers });
		redirect(303, '/account/signin');
	}
} satisfies Actions;
