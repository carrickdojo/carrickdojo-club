// Showing one project on the projector, and marking it as presented (which gives "Showed it off").
// Nobody can mark their own: a mentor who handed one in lets another mentor present it.
import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { requireAwarder } from '#lib/server/rules.ts';
import { decide } from '#lib/server/submissions.ts';
import { loadSubmissionView } from '#lib/server/submission-view.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = await requireAwarder(locals.user);
	return { ...(await loadSubmissionView(params.id)), me: user.id };
};

export const actions = {
	presented: async ({ locals, params }) => {
		const user = await requireAwarder(locals.user);
		const result = await decide(user.id, params.id, 'present', '');
		if (result === 'own') return fail(400, { decideError: 'Another mentor needs to mark yours.' });
		if (result !== 'ok') return fail(400, { decideError: 'This one is not waiting any more.' });
		redirect(303, resolve('/(member)/mentor/present'));
	}
} satisfies Actions;
