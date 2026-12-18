// Every saved avatar, for Champions and Safeguarding Officers. They can look at each one (with the
// owner's nickname) and delete any that should not be there. The member goes back to their classic
// avatar. Both the page and the action check the role themselves.
import { fail } from '@sveltejs/kit';
import { listAllAvatars, requireStaff, staffDeleteAvatar } from '#lib/server/avatars.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireStaff(locals.user);
	return { avatars: await listAllAvatars() };
};

export const actions: Actions = {
	remove: async ({ locals, request }) => {
		await requireStaff(locals.user);
		const id = (await request.formData()).get('id');
		if (typeof id !== 'string') return fail(400, { message: 'Something went wrong.' });
		await staffDeleteAvatar(id);
		return { message: 'Avatar deleted. The member is back on their classic avatar.' };
	}
};
