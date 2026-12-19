// The typing practice page. Practising happens in the browser and costs the database nothing. The
// only thing this file does is save a finished lesson, and only when the member chooses Save. Only
// runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { saveSession } from '#lib/server/typing.ts';
import type { Actions, PageServerLoad } from './$types';

// The layout already sends people who aren't signed in away, but a page's own load runs at the
// same time as the layout's, so it checks too. It reads nothing from the database.
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	return {};
};

// The most a saved session can be, as text. A real one is a few thousand characters at most.
const MAX_BODY = 20000;

export const actions = {
	// Saves the session the browser sends. `saveSession` checks every part of it, so nothing the
	// browser says is trusted.
	save: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const text = formText(await request.formData(), 'session');
		if (!text || text.length > MAX_BODY) {
			return fail(400, { saveError: 'That session could not be read.' });
		}
		let raw: unknown;
		try {
			raw = JSON.parse(text);
		} catch {
			return fail(400, { saveError: 'That session could not be read.' });
		}
		const result = await saveSession(locals.user.id, raw);
		if (!result.ok) return fail(400, { saveError: result.error });
		return { saved: true, wpm: result.wpm, accuracy: result.accuracy, unlocked: result.unlocked };
	}
} satisfies Actions;
