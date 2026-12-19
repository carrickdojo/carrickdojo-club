// The gate for the member area. Every page inside (member) needs someone signed in, so this one
// check covers them all, including pages we add later. These pages are never built in advance, so
// the server knows who is asking. It also reads the sidebar's open/closed cookie, so the sidebar
// is drawn the right way on the first paint, with no flash.
import { redirect } from '@sveltejs/kit';
import { getDeletion } from '#lib/server/deletion.ts';
import { canReviewAny } from '#lib/server/doc-review.ts';
import { isWebmaster } from '#lib/server/publish.ts';
import { isStaff } from '#lib/server/avatars.ts';
import { canAward, canManageImages } from '#lib/server/rules.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) redirect(303, '/signin');
	return {
		sidebarOpen: cookies.get('sidebar_state') === 'true',
		// Does the sidebar show the Award entry? (The award pages check the role again themselves.)
		canAward: await canAward(locals.user.id),
		canReview: await canReviewAny(locals.user.id),
		// The webmaster sees the Publish entry (the Publish pages check the role again themselves)
		canPublish: await isWebmaster(locals.user.id),
		// Image curators see Manage pictures (the pages check the role again themselves)
		canManageImages: await canManageImages(locals.user.id),
		// Champions and Safeguarding Officers see the staff entry (the staff pages check again)
		isStaff: await isStaff(locals.user.id),
		// The date the account will be deleted, if the member has asked for that (shown as a banner)
		deletion: (await getDeletion(locals.user.id))?.toISOString() ?? null
	};
};
