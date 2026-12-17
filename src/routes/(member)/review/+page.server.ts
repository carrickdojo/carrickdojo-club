// The review queue: the docs pages this member can review that need a review now or soon.
import { requireReviewer, reviewQueue } from '#lib/server/doc-review.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	// Checked here too, because a page's load runs alongside the layout's check, not after it
	const user = await requireReviewer(locals.user);
	return await reviewQueue(user.id);
};
