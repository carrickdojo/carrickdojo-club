// The review screen for one page: what the member can read, the earlier reviews, and the form that
// saves a new one. Only for members who can review this page, and "not found" for anyone else.
import { error, fail } from '@sveltejs/kit';
import { OUTCOMES } from '#lib/content-schema.ts';
import { recordReview, requireReviewer, reviewScreen } from '#lib/server/doc-review.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_NOTE = 500;

export const load: PageServerLoad = async ({ locals, params }) => {
	// Checked here too, because a page's load runs alongside the layout's check, not after it
	const user = await requireReviewer(locals.user);
	const screen = await reviewScreen(user.id, params.slug);
	if (!screen) error(404, 'Not found');
	return screen;
};

export const actions = {
	// Saves a review. A note is needed when the page needs work, so the author knows what to fix.
	review: async ({ request, locals, params }) => {
		const user = await requireReviewer(locals.user);
		const data = await request.formData();
		const outcome = OUTCOMES.find((item) => item === formText(data, 'outcome'));
		const note = formText(data, 'note').trim();

		if (!outcome) return fail(400, { error: 'Please choose an outcome.', note, outcome: '' });
		if (note.length > MAX_NOTE) {
			return fail(400, {
				error: `Please keep the note under ${MAX_NOTE} characters.`,
				note,
				outcome
			});
		}
		if (outcome === 'needs-work' && !note) {
			return fail(400, { error: 'Please say what needs work.', note, outcome });
		}

		const result = await recordReview(user.id, params.slug, outcome, note);
		if (result !== 'saved') error(404, 'Not found');
		return { saved: true };
	}
} satisfies Actions;
