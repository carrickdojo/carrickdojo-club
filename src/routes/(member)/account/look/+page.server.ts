// The Look page: choose a colour scheme, change colours and pick how round the corners are. Only
// runs while accounts are on (see hooks.server.ts). Everything sent is run through cleanLook, which
// keeps only known colours in the right form and cuts back a look that would be hard to read.
import { redirect } from '@sveltejs/kit';
import { cleanLook, DEFAULT_LOOK } from '#lib/look.ts';
import { getProfile, saveLook } from '#lib/server/profile.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	const profile = await getProfile(locals.user);
	return { look: profile.look };
};

export const actions = {
	// Saves the look the page sent, as JSON in one field
	save: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const sent = data.get('look');
		let parsed: unknown = null;
		try {
			parsed = JSON.parse(typeof sent === 'string' ? sent : '');
		} catch {
			// Not JSON: cleanLook turns it into the club's own look
		}
		const look = cleanLook(parsed);
		await saveLook(locals.user.id, look);
		return { saved: true, look };
	},

	// Goes back to the club's own look
	reset: async ({ locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await saveLook(locals.user.id, DEFAULT_LOOK);
		return { reset: true, look: DEFAULT_LOOK };
	}
} satisfies Actions;
