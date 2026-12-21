// Answers one question for the header and the sidebar: is someone signed in? If so it also gives the
// nickname and avatar to show beside the account link, their highest belt (for the ring round the
// avatar), the motion and sound settings, their look (colours and corners) and what the sidebar shows (which entries, open or closed,
// and any waiting deletion), and nothing else: no real name, no email. The browser calls it once
// when a page first loads, because most pages are built in advance and can't know who is looking.
// Everything is asked of the database together, and the member's roles only once. Like the other
// account pages, it is "not found" while accounts are off, and it is never cached (see
// hooks.server.ts).
import { json } from '@sveltejs/kit';
import { topBelt } from '#lib/belts.ts';
import { getBelts } from '#lib/server/belts.ts';
import { getProfile } from '#lib/server/profile.ts';
import { sidebarData } from '#lib/server/sidebar.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, cookies }) => {
	if (!locals.user) return json({ signedIn: false });
	const [profile, belts, sidebar] = await Promise.all([
		getProfile(locals.user),
		getBelts(locals.user.id),
		sidebarData(locals.user.id, cookies)
	]);
	const { nickname, avatar, motion, sound, look } = profile;
	return json({
		signedIn: true,
		nickname,
		avatar,
		belt: topBelt(belts),
		motion,
		sound,
		look,
		sidebar
	});
};
