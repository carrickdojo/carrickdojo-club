// The review screen for one page: what the member can read, the earlier reviews, and the form that
// saves a new one. Only for members who can review this page, and "not found" for anyone else.
import { error, fail } from '@sveltejs/kit';
import { OUTCOMES } from '#lib/content-schema.ts';
import {
	canReview,
	currentHash,
	recordReview,
	requireReviewer,
	reviewQueue,
	reviewScreen
} from '#lib/server/doc-review.ts';
import { pageBySlug } from '#lib/content.ts';
import {
	discardDraft,
	fingerprint,
	getDraft,
	MAX_BODY,
	saveDraft
} from '#lib/server/content-draft.ts';
import { publishPreview } from '#lib/server/publish.ts';
import { reviewDocument } from '#lib/server/review-source.ts';
import { formText } from '#lib/server/helpers.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_NOTE = 500;

export const load: PageServerLoad = async ({ locals, params }) => {
	// Checked here too, because a page's load runs alongside the layout's check, not after it
	const user = await requireReviewer(locals.user);
	// The page's open draft, if it has one: a review covers the draft in place of the built page
	const draft = await getDraft(params.slug);
	const screen = await reviewScreen(user.id, params.slug, draft);
	if (!screen) error(404, 'Not found');
	// The page text and its changes come as a promise, so the screen shows at once and the document
	// fills in when GitHub answers
	return {
		...screen,
		document: reviewDocument(screen.file, screen.beforeCommit, draft),
		// What publishing would change. Only the webmaster gets it, and nothing is written.
		publish: screen.canPublish ? publishPreview(params.slug, draft) : undefined
	};
};

// The page, if there is one and this member may review (and so edit) it. Anyone else gets "not found".
async function editablePage(user: { id: string }, slug: string) {
	const page = pageBySlug(slug);
	if (!page || !(await canReview(user.id, page))) error(404, 'Not found');
	return page;
}

export const actions = {
	// Saves the page text as the page's draft: starts one, or replaces the open one. Nothing goes
	// live. `basis` is the fingerprint of the text the editor started from, so an edit can't
	// overwrite a newer draft that someone else saved in the meantime.
	saveDraft: async ({ request, locals, params }) => {
		const user = await requireReviewer(locals.user);
		await editablePage(user, params.slug);
		const data = await request.formData();
		const body = `${formText(data, 'body').replaceAll('\r\n', '\n').trimEnd()}\n`;
		if (body.trim() === '') return fail(400, { draftError: 'The page can not be empty.' });
		if (body.length > MAX_BODY) return fail(400, { draftError: 'The page is too long.' });

		const draft = await getDraft(params.slug);
		if (formText(data, 'basis') !== (draft?.fingerprint ?? currentHash(params.slug))) {
			return fail(409, {
				draftError:
					'The page changed since you opened it. Please reload the page and make your edit again.'
			});
		}
		if (fingerprint(body) === (draft?.fingerprint ?? currentHash(params.slug))) {
			return fail(400, { draftError: 'There are no changes to save.' });
		}
		await saveDraft(user.id, params.slug, body, draft?.fields ?? {});
		return { draftSaved: true };
	},

	// Throws the page's draft away, so the page is the built one again
	discardDraft: async ({ locals, params }) => {
		const user = await requireReviewer(locals.user);
		await editablePage(user, params.slug);
		await discardDraft(params.slug);
		return { draftDiscarded: true };
	},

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

		const result = await recordReview(user.id, params.slug, outcome, note, formText(data, 'seen'));
		if (result === 'changed') {
			return fail(409, {
				error:
					'This page changed while you were reading it. Please reload the page and read it again before you review it.',
				note,
				outcome
			});
		}
		if (result !== 'saved') error(404, 'Not found');
		// The next page waiting for this reviewer, so they can carry straight on
		const { items } = await reviewQueue(user.id);
		const next = items.find((item) => item.slug !== params.slug && item.state !== 'needs-work');
		return { saved: true, next: next ? { slug: next.slug, title: next.title } : undefined };
	}
} satisfies Actions;
