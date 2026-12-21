// Pins or unpins one of the signed-in member's own achievements as a favourite (up to three), which
// are shown first on their profile. The browser sends { "id": "welcome", "pinned": true }. Like the
// other account calls it is "not found" while accounts are off (see hooks.server.ts).
import { error, json } from '@sveltejs/kit';
import { findAchievement } from '#lib/achievements.ts';
import { MAX_PINNED, setPinned } from '#lib/server/achievements.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const body: unknown = await request.json().catch(() => null);
	const id = typeof body === 'object' && body !== null && 'id' in body ? body.id : undefined;
	const pinned =
		typeof body === 'object' && body !== null && 'pinned' in body ? body.pinned : undefined;
	if (typeof id !== 'string' || !findAchievement(id) || typeof pinned !== 'boolean')
		error(400, 'Not an achievement');
	const result = await setPinned(locals.user.id, id, pinned);
	if (result === 'too-many') return json({ ok: false, reason: `You can pin up to ${MAX_PINNED}.` });
	if (result === 'not-held')
		return json({ ok: false, reason: 'You have not earned that one yet.' });
	return json({ ok: true });
};
