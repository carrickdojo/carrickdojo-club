// What the sidebar needs to know about the member: which entries they may see, whether it starts
// open (the `sidebar_state` cookie) and whether their account is waiting to be deleted. The member
// area's layout and `/api/session` (for the public pages, which are built in advance) both use it.
// The member's roles are read from the database once and every entry is worked out from them, and
// the three questions are asked together, so this costs two queries, not eight.
import type { Cookies } from '@sveltejs/kit';
import { getDeletion } from '#lib/server/deletion.ts';
import { rolesCanReview } from '#lib/server/doc-review.ts';
import { rolesAreWebmaster } from '#lib/server/publish.ts';
import { rolesAreStaff } from '#lib/server/avatars.ts';
import { getRoles } from '#lib/server/roles.ts';
import {
	getRules,
	rolesCanAward,
	rolesCanManageImages,
	rolesCanManageSounds,
	rolesCanReviewSounds
} from '#lib/server/rules.ts';

export async function sidebarData(userId: string, cookies: Cookies) {
	const [roles, rules, deletion] = await Promise.all([
		getRoles(userId),
		getRules(),
		getDeletion(userId)
	]);
	return {
		sidebarOpen: cookies.get('sidebar_state') === 'true',
		// Does the sidebar show the Award entry? (The award pages check the role again themselves.)
		canAward: rolesCanAward(rules, roles),
		canReview: rolesCanReview(roles),
		// The webmaster sees the Publish entry (the Publish pages check the role again themselves)
		canPublish: rolesAreWebmaster(roles),
		// Image curators see Manage pictures (the pages check the role again themselves)
		canManageImages: rolesCanManageImages(roles),
		// Sound reviewers see Review sounds (the pages check the role again themselves)
		canReviewSounds: rolesCanReviewSounds(roles),
		// Sound curators see Manage sounds (the pages check the role again themselves)
		canManageSounds: rolesCanManageSounds(roles),
		// Champions and Safeguarding Officers see the staff entry (the staff pages check again)
		isStaff: rolesAreStaff(roles),
		// The date the account will be deleted, if the member has asked for that (shown as a banner)
		deletion: deletion?.toISOString() ?? null
	};
}

export type SidebarData = Awaited<ReturnType<typeof sidebarData>>;
