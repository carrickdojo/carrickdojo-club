// The email sign-in page. Someone gives their email and password. This is separate from /signin,
// which is where ninjas type the code from their slip. Only runs while accounts are on.
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { getAuth } from '#lib/server/auth.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// Already signed in? Go to your profile instead of showing the form.
export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, '/mise');
	// After choosing a new password the person comes here with ?reset=1, so we can say it worked
	return { reset: url.searchParams.get('reset') === '1' };
};

// The form action runs when the form is sent. We send back the email, but never the password.
export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const email = formText(data, 'email').trim().toLowerCase();
		const password = formText(data, 'password');

		if (!email || !password) {
			return fail(400, { error: 'Please enter your email and password.', email });
		}

		try {
			// This checks the password and signs the person in. The cookie is set for us.
			await getAuth().api.signInEmail({ body: { email, password } });
		} catch (err) {
			if (err instanceof APIError && err.statusCode === 429) {
				return fail(429, { error: 'Too many tries. Please wait a minute.', email });
			}
			if (err instanceof APIError && err.statusCode < 500) {
				// One message for a wrong email and a wrong password, so a stranger can't tell which
				return fail(400, { error: 'That email or password is not right.', email });
			}
			// Never log the email or password
			console.error('Sign-in failed:', err instanceof Error ? err.message : 'unknown error');
			return fail(500, { error: 'Sorry, signing in is not working right now.', email });
		}

		redirect(303, '/mise');
	}
} satisfies Actions;
