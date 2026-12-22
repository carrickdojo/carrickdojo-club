// The sound review queue, for Sound reviewers only (everyone else gets "not found"). A reviewer
// listens to a waiting sound and approves it (choosing its group, tags and description, and the site
// then writes its file), sends it back with a note or turns it down with a note.
import { fail } from '@sveltejs/kit';
import { formText } from '#lib/server/helpers.ts';
import { requireSoundReviewer } from '#lib/server/rules.ts';
import { decideSound, listQueue } from '#lib/server/sound-submissions.ts';
import { listGroups } from '#lib/server/sounds.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = await requireSoundReviewer(locals.user);
	const [queue, groups] = await Promise.all([listQueue(user.id), listGroups()]);
	return { queue, groups };
};

export const actions = {
	decide: async ({ request, locals }) => {
		const user = await requireSoundReviewer(locals.user);
		const form = await request.formData();
		const outcome = formText(form, 'outcome');
		if (outcome !== 'approved' && outcome !== 'changes' && outcome !== 'rejected')
			return fail(400, { message: 'Choose what to do with the sound.' });
		const problem = await decideSound(
			user.id,
			formText(form, 'id'),
			outcome,
			formText(form, 'note'),
			// The words for the library, needed when approving (checked there)
			{
				title: formText(form, 'title').trim(),
				description: formText(form, 'description').trim(),
				category: formText(form, 'category'),
				tags: formText(form, 'tags')
			}
		);
		if (problem) return fail(400, { message: problem });
		return { decided: outcome };
	}
} satisfies Actions;
