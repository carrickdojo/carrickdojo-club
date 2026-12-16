// The sign-up page. Someone gives a name, an email and a password, and we make an account and
// sign them in. Only runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { getAuth } from '#lib/server/auth.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// Better Auth accepts passwords of 8 to 128 characters, so we say so before sending
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

// Already signed in? Go to the account page instead of showing the form.
export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/account');
};

// The form action runs when the form is sent. `fail` sends the person back to the form with a
// friendly message. We send back the name and email, but never the password.
export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const name = formText(data, 'name').trim();
		const email = formText(data, 'email').trim().toLowerCase();
		const password = formText(data, 'password');

		if (!name || name.length > 100) {
			return fail(400, { error: 'Please enter your name.', name, email });
		}
		// A simple check: something, an @, something, a dot, something. The real check is that a
		// message can be sent there, which comes later.
		if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
			return fail(400, { error: 'Please enter a valid email address.', name, email });
		}
		if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
			return fail(400, {
				error: `Your password needs ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`,
				name,
				email
			});
		}

		try {
			// This makes the account and signs the person in. The cookie is set for us.
			await getAuth().api.signUpEmail({ body: { name, email, password } });
		} catch (err) {
			if (err instanceof APIError && err.statusCode === 429) {
				return fail(429, { error: 'Too many tries. Please wait a minute.', name, email });
			}
			if (err instanceof APIError && err.statusCode < 500) {
				// Don't say whether the email is already in use, which would tell a stranger who has an
				// account. The same words cover every other refusal.
				return fail(400, {
					error: "We couldn't make that account. If you already have one, sign in instead.",
					name,
					email
				});
			}
			// Never log the name, email or password
			console.error('Sign-up failed:', err instanceof Error ? err.message : 'unknown error');
			return fail(500, { error: 'Sorry, signing up is not working right now.', name, email });
		}

		redirect(303, '/account');
	}
} satisfies Actions;
