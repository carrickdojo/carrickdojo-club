// A signed-in member put a library sound in a web page. The web page tool says so here, and the
// member gets the "Sound designer" achievement (trigger `insert-sound` in achievements.json). Like
// the other account calls it is "not found" while accounts are off (see hooks.server.ts). It takes
// the member's word, as the achievement only matters to the member themselves.
import { error, json } from '@sveltejs/kit';
import { awardAuto } from '#lib/server/achievements.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	await awardAuto(locals.user.id, 'insert-sound');
	return json({ ok: true });
};
