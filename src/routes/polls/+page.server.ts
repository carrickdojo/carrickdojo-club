// The polls list for a signed-in ninja: today's questionnaires and which they have finished.
// Mentors and the projector screen are sent to their own pages.
import { redirect } from '@sveltejs/kit';
import { currentStatus, me, PollsError, signout } from '#lib/server/polls-api.ts';
import { SIGNIN_COOKIE } from '#lib/server/signin.ts';
import { questionnaires } from '#lib/server/polls.ts';
import type { Actions, PageServerLoad } from './$types';

// Runs on the server before the page is shown. Anyone not signed in goes to the sign-in page.
export const load: PageServerLoad = async ({ locals, cookies, fetch }) => {
	if (!locals.token) redirect(303, '/signin');

	try {
		const { code, kind, session, voted } = await me(fetch, locals.token);
		if (kind === 'mentor') redirect(303, '/mentor');
		if (kind === 'screen') redirect(303, '/screen/polls');

		const polls = await Promise.all(
			questionnaires
				.filter((q) => q.session === session)
				.map(async (q) => ({
					slug: q.slug,
					title: q.title,
					status: await currentStatus(fetch, q),
					voted: q.polls.every((poll) => voted.includes(poll.id))
				}))
		);

		return { code, polls };
	} catch (err) {
		// The sign-in has ended (or was never valid): clear the cookie and start again
		if (err instanceof PollsError && err.status === 401) {
			cookies.delete(SIGNIN_COOKIE, { path: '/' });
			redirect(303, '/signin');
		}
		throw err;
	}
};

// The form actions: what happens when the "Sign out" button is pressed
export const actions = {
	signout: async ({ locals, cookies, fetch }) => {
		if (locals.token) await signout(fetch, locals.token).catch(() => undefined);
		cookies.delete(SIGNIN_COOKIE, { path: '/' });
		redirect(303, '/signin');
	}
} satisfies Actions;
