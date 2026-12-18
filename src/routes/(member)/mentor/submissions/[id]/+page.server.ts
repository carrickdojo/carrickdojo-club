// One handed-in project, for a mentor to look at and decide: approve it (which gives the achievement
// or belt) or send it back with a comment. Nobody can decide their own.
import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formText } from '#lib/server/helpers.ts';
import { requireAwarder } from '#lib/server/rules.ts';
import { decide } from '#lib/server/submissions.ts';
import { loadSubmissionView } from '#lib/server/submission-view.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = await requireAwarder(locals.user);
	return { ...(await loadSubmissionView(params.id)), me: user.id };
};

const problems = {
	'not-found': 'That one was not found.',
	own: 'You cannot decide your own project. Ask another mentor.',
	already: 'Someone has already decided this one.',
	'wrong-kind': 'That is not the right action for this one.'
} as const;

async function run(
	action: 'approve' | 'present' | 'changes',
	{ request, locals, params }: { request: Request; locals: App.Locals; params: { id: string } }
) {
	const user = await requireAwarder(locals.user);
	const comment = formText(await request.formData(), 'comment');
	const result = await decide(user.id, params.id, action, comment);
	if (result !== 'ok') return fail(400, { decideError: problems[result] });
	redirect(303, resolve('/(member)/mentor/submissions'));
}

export const actions = {
	approve: (event) => run('approve', event),
	changes: (event) => run('changes', event)
} satisfies Actions;
