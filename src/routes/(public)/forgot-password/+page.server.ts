// "Forgot your password?": someone gives their email and we send a link to choose a new one. The
// answer is always the same, whether or not that email has an account, so a stranger can't use this
// page to find out who has one. Only runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { getAuth } from '#lib/server/auth.ts';
import { emailReady } from '#lib/server/email.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

// Signed in already? Changing the password is on the account page.
export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/account');
};

export const actions = {
	default: async ({ request, url }) => {
		const email = formText(await request.formData(), 'email')
			.trim()
			.toLowerCase();
		if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
			return fail(400, { error: 'Please enter a valid email address.', email });
		}
		if (!emailReady()) {
			return fail(503, {
				error: 'Email is not set up on this site yet. Please ask a mentor.',
				email
			});
		}

		try {
			// Sends the email if there is an account, and does nothing if not. Either way it says yes.
			// It goes through Better Auth's web handler, not a direct call, so the "3 requests per
			// 10 minutes" limit applies (the limit only watches real web requests).
			const headers = new Headers({ 'content-type': 'application/json', origin: url.origin });
			for (const name of ['x-forwarded-for', 'x-real-ip', 'user-agent']) {
				const value = request.headers.get(name);
				if (value) headers.set(name, value);
			}
			const response = await getAuth().handler(
				new Request(`${url.origin}/api/auth/request-password-reset`, {
					method: 'POST',
					headers,
					body: JSON.stringify({ email, redirectTo: '/reset-password' })
				})
			);
			if (response.status === 429) {
				return fail(429, { error: 'Too many tries. Please wait a few minutes.', email });
			}
			if (!response.ok) throw new Error(`status ${response.status}`);
		} catch (err) {
			// Never log the email
			console.error(
				'Password reset request failed:',
				err instanceof Error ? err.message : 'unknown'
			);
			return fail(500, {
				error: 'Sorry, we could not send that just now. Please try again later.',
				email
			});
		}
		return { sent: true };
	}
} satisfies Actions;
