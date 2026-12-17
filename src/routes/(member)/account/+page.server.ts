// The account settings page: who is signed in, signing out, and deleting the account. Only runs
// while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { getAuth } from '#lib/server/auth.ts';
import { cancelDeletion, GRACE_DAYS, getDeletion, requestDeletion } from '#lib/server/deletion.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// Not signed in? Go to the sign-in page. Otherwise show the account.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	return {
		user: locals.user,
		graceDays: GRACE_DAYS,
		deletion: (await getDeletion(locals.user.id))?.toISOString() ?? null
	};
};

export const actions = {
	// The sign-out button sends a form here. Better Auth ends the session and clears the cookie.
	signout: async ({ request }) => {
		await getAuth().api.signOut({ headers: request.headers });
		redirect(303, '/signin');
	},

	// Ends every session, on every device. Better Auth does this for the signed-in person only.
	signoutAll: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await getAuth().api.revokeSessions({ headers: request.headers });
		redirect(303, '/signin');
	},

	// Starts the countdown to deleting the account. The password is asked for again, so someone
	// who finds a signed-in computer can't delete the account.
	requestDelete: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const password = formText(await request.formData(), 'password');
		if (!password) return fail(400, { deleteError: 'Please type your password.' });

		try {
			await getAuth().api.verifyPassword({ body: { password }, headers: request.headers });
		} catch {
			return fail(400, { deleteError: 'That password is not right.' });
		}

		await requestDeletion(locals.user.id);
		return { deletionRequested: true };
	},

	// Stops the countdown
	cancelDelete: async ({ locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await cancelDeletion(locals.user.id);
		return { deletionCancelled: true };
	}
} satisfies Actions;
