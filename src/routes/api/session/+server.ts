// Answers one question for the header: is someone signed in? If so it also gives the nickname and
// avatar to show beside the account link, and the motion and sound settings, and nothing else: no real name, no email. The header
// calls it in the browser, because most pages are built in advance and can't know who is looking.
// Like the other account pages, it is "not found" while accounts are off, and it is never cached
// (see hooks.server.ts).
import { json } from '@sveltejs/kit';
import { getProfile } from '#lib/server/profile.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ signedIn: false });
	const { nickname, avatar, motion, sound } = await getProfile(locals.user);
	return json({ signedIn: true, nickname, avatar, motion, sound });
};
