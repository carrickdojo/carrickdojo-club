// The mentor page: live counts, closing a poll early, and signing everyone out. Only a mentor's
// code can use it, and every action checks that again on the server.
import { fail, redirect } from '@sveltejs/kit';
import { questionnaires, status } from '#lib/server/polls.ts';
import {
	finalise,
	live,
	me,
	PollsError,
	signout,
	signoutAll,
	type Live
} from '#lib/server/polls-api.ts';
import { SIGNIN_COOKIE } from '#lib/server/signin.ts';
import type { Actions, PageServerLoad } from './$types';

/** Mentor codes only. finalise() sends no token, so this check is what protects it. */
async function mentor(
	fetch: typeof globalThis.fetch,
	token: string | undefined,
	clearSignin: () => void
) {
	if (!token) redirect(303, '/signin');

	const info = await me(fetch, token).catch((err: unknown) => {
		if (err instanceof PollsError && err.status === 401) {
			clearSignin();
			redirect(303, '/signin');
		}
		throw err;
	});

	if (info.kind !== 'mentor') redirect(303, info.kind === 'screen' ? '/screen/polls' : '/polls');
	return { token, info };
}

// Logs what failed without any personal detail. Never log codes, tokens or answers.
const logError = (what: string, err: unknown) =>
	console.error(`${what} failed:`, err instanceof Error ? err.message : 'unknown error');

// Runs before the page is shown: finds today's questionnaires and asks for live totals
export const load: PageServerLoad = async ({ locals, cookies, fetch }) => {
	const { token, info } = await mentor(fetch, locals.token, () =>
		cookies.delete(SIGNIN_COOKIE, { path: '/' })
	);

	const today = questionnaires
		.filter((q) => q.session === info.session)
		.sort((a, b) => a.opens.getTime() - b.opens.getTime());

	// Totals only, never how anyone voted
	let counts: Live | null = null;
	try {
		counts = await live(
			fetch,
			token,
			today.flatMap((q) => q.polls.map((poll) => poll.id))
		);
	} catch (err) {
		logError('Live counts', err);
	}

	return {
		signedIn: counts?.signed_in ?? null,
		offline: counts === null,
		questionnaires: today.map((q) => {
			const polls = q.polls.map((poll) => counts?.polls[poll.id]);
			// Closed early by a mentor: every poll has been finalised
			const finalised = polls.every((poll) => poll?.finalised === true);
			return {
				slug: q.slug,
				title: q.title,
				opens: q.opens,
				closes: q.closes,
				status: finalised ? 'closed' : status(q),
				voted: Math.max(0, ...polls.map((poll) => poll?.votes ?? 0))
			};
		})
	};
};

// The buttons on the page. Each one checks the person is a mentor before doing anything.
export const actions = {
	close: async ({ request, locals, cookies, fetch }) => {
		const { info } = await mentor(fetch, locals.token, () =>
			cookies.delete(SIGNIN_COOKIE, { path: '/' })
		);

		const slug = (await request.formData()).get('slug');
		const questionnaire = questionnaires.find((q) => q.slug === slug && q.session === info.session);
		if (!questionnaire) return fail(404, { message: 'Poll not found.' });
		if (status(questionnaire) === 'upcoming') {
			return fail(409, { message: "That poll hasn't opened yet." });
		}

		try {
			await Promise.all(questionnaire.polls.map((poll) => finalise(fetch, poll.id)));
		} catch (err) {
			logError('Closing', err);
			return fail(500, { message: 'Closing failed. Please try again.' });
		}

		return { message: `Closed "${questionnaire.title}".` };
	},

	signoutEveryone: async ({ locals, cookies, fetch }) => {
		const { token } = await mentor(fetch, locals.token, () =>
			cookies.delete(SIGNIN_COOKIE, { path: '/' })
		);

		try {
			const { signed_out } = await signoutAll(fetch, token);
			return {
				message: `Signed out ${signed_out} ${signed_out === 1 ? 'ninja' : 'ninjas'}.`
			};
		} catch (err) {
			logError('Signing everyone out', err);
			return fail(500, { message: 'Signing everyone out failed. Please try again.' });
		}
	},

	signout: async ({ locals, cookies, fetch }) => {
		if (locals.token) await signout(fetch, locals.token).catch(() => undefined);
		cookies.delete(SIGNIN_COOKIE, { path: '/' });
		redirect(303, '/signin');
	}
} satisfies Actions;
