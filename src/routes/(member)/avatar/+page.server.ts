// Your avatar: the classic picker, and your saved pixel art avatars (choose one, change one, rename
// it, delete it, or start a new one). Only runs while accounts are on (see hooks.server.ts).
import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { cleanAvatar } from '#lib/avatar.ts';
import { AVATAR_SIZES, MAX_AVATARS } from '#lib/avatars.ts';
import { blankPixel } from '#lib/pixel.ts';
import {
	avatarToProject,
	checkAvatarTitle,
	deleteAvatar,
	listOwnAvatars,
	renameAvatar,
	useAvatar
} from '#lib/server/avatars.ts';
import { formText } from '#lib/server/helpers.ts';
import { getProfile, saveAvatar } from '#lib/server/profile.ts';
import { createProject } from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	return {
		profile: await getProfile(locals.user),
		avatars: await listOwnAvatars(locals.user.id),
		max: MAX_AVATARS,
		sizes: AVATAR_SIZES
	};
};

export const actions = {
	// The classic picker sends four choices. cleanAvatar drops anything that is not on our lists.
	// Saving it makes the classic avatar the current one.
	classic: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		await saveAvatar(
			locals.user.id,
			cleanAvatar({
				body: formText(data, 'body'),
				colour: formText(data, 'colour'),
				hat: formText(data, 'hat'),
				face: formText(data, 'face')
			})
		);
		return { classicSaved: true };
	},

	// Makes one of your saved avatars the current one
	use: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const id = formText(await request.formData(), 'id');
		const profile = await getProfile(locals.user);
		if (!(await useAvatar(locals.user.id, id, profile.avatar))) {
			return fail(404, { avatarError: 'That avatar was not found.' });
		}
		return { usedId: id };
	},

	rename: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const data = await request.formData();
		const title = formText(data, 'title');
		const problem = checkAvatarTitle(title);
		if (problem) return fail(400, { avatarError: problem });
		if (!(await renameAvatar(locals.user.id, formText(data, 'id'), title))) {
			return fail(404, { avatarError: 'That avatar was not found.' });
		}
		return { renamed: true };
	},

	remove: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		await deleteAvatar(locals.user.id, formText(await request.formData(), 'id'));
		return { removed: true };
	},

	// Opens a copy of a saved avatar in the pixel art tool, to change it. Save it as a new avatar
	// there (the old one stays until you delete it).
	edit: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const made = await avatarToProject(locals.user.id, formText(await request.formData(), 'id'));
		if (made === 'limit') {
			return fail(400, {
				avatarError: 'You have the most projects you can have. Delete one first.'
			});
		}
		if (made === 'not-found') return fail(404, { avatarError: 'That avatar was not found.' });
		redirect(303, resolve('/(member)/projects/[slug]', { slug: made.slug }));
	},

	// Starts a new, empty pixel art picture of the size chosen, ready to draw an avatar
	create: async ({ request, locals }) => {
		if (!locals.user) redirect(303, '/signin');
		const size = Number(formText(await request.formData(), 'size'));
		if (!AVATAR_SIZES.includes(size)) return fail(400, { avatarError: 'Please pick a size.' });
		const made = await createProject(locals.user.id, 'pixel', 'My avatar', blankPixel(size));
		if (made === 'limit') {
			return fail(400, {
				avatarError: 'You have the most projects you can have. Delete one first.'
			});
		}
		redirect(303, resolve('/(member)/projects/[slug]', { slug: made.slug }));
	}
} satisfies Actions;
