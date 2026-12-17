// The page the emailed link brings you to. Better Auth checks the link and sends you here with
// ?token=... (or ?error=INVALID_TOKEN). You choose a new password, and we use the token to set it.
// Only runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { getAuth } from '#lib/server/auth.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// Better Auth accepts passwords of 8 to 128 characters, so we say so before sending
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

export const load: PageServerLoad = ({ url }) => {
	const token = url.searchParams.get('token') ?? '';
	return { token, invalid: !token || url.searchParams.has('error') };
};

export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const token = formText(data, 'token');
		const password = formText(data, 'password');
		const again = formText(data, 'again');

		if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
			return fail(400, {
				error: `Your password needs ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`,
				token
			});
		}
		if (password !== again) {
			return fail(400, { error: 'The two passwords are not the same.', token });
		}

		try {
			// Checks the token, sets the new password, uses the token up and signs out other devices
			await getAuth().api.resetPassword({ body: { newPassword: password, token } });
		} catch (err) {
			if (err instanceof APIError && err.statusCode < 500) {
				return fail(400, {
					error: 'This link has expired or was already used. Please ask for a new one.',
					token: ''
				});
			}
			console.error('Password reset failed:', err instanceof Error ? err.message : 'unknown');
			return fail(500, { error: 'Sorry, we could not change it just now.', token });
		}
		redirect(303, '/signin?reset=1');
	}
} satisfies Actions;
