// The review screen for one page: what the member can read, the earlier reviews, and the form that
// saves a new one. Only for members who can review this page, and "not found" for anyone else.
import { error, fail } from '@sveltejs/kit';
import { OUTCOMES } from '#lib/content-schema.ts';
import {
	recordReview,
	requireReviewer,
	reviewQueue,
	reviewScreen
} from '#lib/server/doc-review.ts';
import { reviewDocument } from '#lib/server/review-source.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_NOTE = 500;

export const load: PageServerLoad = async ({ locals, params }) => {
	// Checked here too, because a page's load runs alongside the layout's check, not after it
	const user = await requireReviewer(locals.user);
	const screen = await reviewScreen(user.id, params.slug);
	if (!screen) error(404, 'Not found');
	// The page text and its changes come as a promise, so the screen shows at once and the document
	// fills in when GitHub answers
	return { ...screen, document: reviewDocument(screen.file, screen.beforeCommit) };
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
		// The next page waiting for this reviewer, so they can carry straight on
		const { items } = await reviewQueue(user.id);
		const next = items.find((item) => item.slug !== params.slug && item.state !== 'needs-work');
		return { saved: true, next: next ? { slug: next.slug, title: next.title } : undefined };
	}
} satisfies Actions;
