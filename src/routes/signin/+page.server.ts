// The sign-in page. A child types the code from their slip. If the polls plugin accepts it, we
// keep the token in a cookie and send them to the right page for their kind of code.
import { fail, redirect } from '@sveltejs/kit';
import { todaysSession } from '#lib/server/sessions.ts';
import { PollsError, signin, type CodeKind } from '#lib/server/polls-api.ts';
import { SIGNIN_COOKIE, cookieOptions } from '#lib/server/signin.ts';
import type { Actions, PageServerLoad } from './$types';

// If already signed in, go straight to the polls. Otherwise say whether there is a session today.
export const load: PageServerLoad = ({ locals }) => {
	if (locals.token) redirect(303, '/polls');
	return { sessionToday: todaysSession() !== null };
};

// The form action: runs when the code is submitted. `fail` sends the child back to the form with
// a friendly message, while `redirect` moves them on after a successful sign-in.
export const actions = {
	default: async ({ request, cookies, fetch }) => {
		const value = (await request.formData()).get('code');
		const code = typeof value === 'string' ? value.trim() : '';

		if (!code) return fail(400, { error: 'Please enter the code from your slip.' });

		const session = todaysSession();
		if (!session) return fail(400, { error: "There's no session today." });

		let token: string;
		let kind: CodeKind;
		try {
			({ token, kind } = await signin(fetch, session.id, code, session.end));
		} catch (err) {
			if (err instanceof PollsError && (err.status === 400 || err.status === 429)) {
				return fail(err.status, { error: err.message });
			}
			// Never log the code
			console.error('Sign-in failed:', err instanceof Error ? err.message : 'unknown error');
			return fail(500, {
				error: 'Sorry, signing in is not working right now. Please tell a mentor.'
			});
		}

		cookies.set(SIGNIN_COOKIE, token, cookieOptions());
		redirect(303, kind === 'mentor' ? '/mentor' : kind === 'screen' ? '/screen/polls' : '/polls');
	}
} satisfies Actions;
