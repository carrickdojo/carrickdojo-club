// The member's own typing stats: totals, the keys that need practice, recent sessions, and the
// controls to download or delete them. Only the signed-in member's own stats are ever read (the
// rules are in src/lib/server/typing.ts). Only runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { deleteAllStats, deleteSession, getSessions, getSummary } from '#lib/server/typing.ts';
import type { Actions, PageServerLoad } from './$types';

// How many sessions to list at a time
const PAGE_SIZE = 20;

// One read for the totals, and one for a page of recent sessions. `?before=` asks for the next
// older page.
export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) redirect(303, '/signin');
	const [summary, page] = await Promise.all([
		getSummary(locals.user.id),
		getSessions(locals.user.id, PAGE_SIZE, url.searchParams.get('before') ?? undefined)
	]);
	return { summary, sessions: page.sessions, more: page.more };
};

export const actions = {
	// Deletes one saved session. The totals are worked out again from the rest.
	deleteSession: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = formText(await request.formData(), 'id');
		const deleted = await deleteSession(locals.user.id, id);
		if (!deleted) return fail(404, { error: 'That session was not found.' });
		return { deleted: true };
	},

	// Deletes every typing session and the totals. The box must be ticked, so a stray click does
	// nothing.
	deleteAll: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		if (formText(await request.formData(), 'confirm') !== 'yes') {
			return fail(400, { error: 'Please tick the box to say you are sure.' });
		}
		await deleteAllStats(locals.user.id);
		return { deletedAll: true };
	}
} satisfies Actions;
