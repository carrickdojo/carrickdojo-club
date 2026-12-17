// Your own profile page: your nickname and bio, and a form to change them. Only runs while
// accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { cleanAvatar } from '#lib/avatar.ts';
import { formText } from '#lib/server/helpers.ts';
import { getAchievements } from '#lib/server/achievements.ts';
import { getBelts } from '#lib/server/belts.ts';
import { getRoles } from '#lib/server/roles.ts';
import { checkProfileText, getProfile, saveAvatar, saveProfile } from '#lib/server/profile.ts';
import type { Actions, PageServerLoad } from './$types';

// Not signed in? Go to the sign-in page. Otherwise show the profile.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/account/signin');
	return {
		profile: await getProfile(locals.user),
		roles: await getRoles(locals.user.id),
		belts: await getBelts(locals.user.id),
		achievements: await getAchievements(locals.user.id)
	};
};

// The form action runs when the form is sent. `fail` sends the person back to the form with a
// friendly message and what they typed.
export const actions = {
	save: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/account/signin');

		const data = await request.formData();
		const nickname = formText(data, 'nickname').trim();
		const bio = formText(data, 'bio').trim();

		const problem = checkProfileText(nickname, bio);
		if (problem) return fail(400, { error: problem, nickname, bio });

		await saveProfile(locals.user.id, nickname, bio);
		return { saved: true };
	},

	// The avatar picker sends the four choices. cleanAvatar drops anything that is not on our lists.
	avatar: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/account/signin');

		const data = await request.formData();
		const avatar = cleanAvatar({
			body: formText(data, 'body'),
			colour: formText(data, 'colour'),
			hat: formText(data, 'hat'),
			face: formText(data, 'face')
		});

		await saveAvatar(locals.user.id, avatar);
		return { avatarSaved: true };
	}
} satisfies Actions;
