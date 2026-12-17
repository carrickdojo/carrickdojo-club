// The gate for the review pages. Everything inside /review is for people who can review pages, so
// this one check covers every page we add here later. Anyone else sees "not found".
import { requireReviewer } from '#lib/server/doc-review.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	await requireReviewer(locals.user);
	return {};
};
