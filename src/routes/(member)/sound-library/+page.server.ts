// The sound library gallery: every sound in the library, for every signed-in member. It searches by
// words, group and tag, and shows one page at a time. A member can report a sound, which a Sound
// curator then looks at.
import { error, fail } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { listGroups, popularTags, reportSound, searchSounds } from '#lib/server/sounds.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) error(404, 'Not found');
	const search = {
		q: (url.searchParams.get('q') ?? '').slice(0, 60).trim(),
		category: (url.searchParams.get('category') ?? '').slice(0, 24),
		tag: (url.searchParams.get('tag') ?? '').slice(0, 20),
		page: Number(url.searchParams.get('page')) || 1
	};
	const [result, groups, tags] = await Promise.all([
		searchSounds(search),
		listGroups(),
		popularTags(30)
	]);
	return { search, ...result, groups, tags };
};

export const actions = {
	report: async ({ request, locals }) => {
		if (!locals.user) error(404, 'Not found');
		const id = formText(await request.formData(), 'id');
		if (!(await reportSound(locals.user.id, id)))
			return fail(400, { message: 'That sound could not be reported.' });
		return { reported: true };
	}
} satisfies Actions;
