// Your own profile page: your nickname and bio, and a form to change them. Only runs while
// accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { getAchievements } from '#lib/server/achievements.ts';
import { getBelts } from '#lib/server/belts.ts';
import { getRoles } from '#lib/server/roles.ts';
import { checkProfileText, getProfile, saveProfile } from '#lib/server/profile.ts';
import type { Actions, PageServerLoad } from './$types';

// Not signed in? Go to the sign-in page. Otherwise show the profile.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	// The four questions don't depend on each other, so the database is asked all at once
	const [profile, roles, belts, achievements] = await Promise.all([
		getProfile(locals.user),
		getRoles(locals.user.id),
		getBelts(locals.user.id),
		getAchievements(locals.user.id)
	]);
	return { profile, roles, belts, achievements };
};

// The form action runs when the form is sent. `fail` sends the person back to the form with a
// friendly message and what they typed.
export const actions = {
	save: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');

		const data = await request.formData();
		const nickname = formText(data, 'nickname').trim();
		const bio = formText(data, 'bio').trim();

		const problem = checkProfileText(nickname, bio);
		if (problem) return fail(400, { error: problem, nickname, bio });

		await saveProfile(locals.user.id, nickname, bio);
		return { saved: true };
	}
} satisfies Actions;
