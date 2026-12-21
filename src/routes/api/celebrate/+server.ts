// The achievements a member has earned but not yet celebrated (the reveal that opens in the browser),
// and the call that says they have been. Only for signed-in members, and nothing else is sent.
// Like the other account calls it is "not found" while accounts are off and is never cached (see
// hooks.server.ts).
import { error, json } from '@sveltejs/kit';
import { getUncelebrated, markCelebrated } from '#lib/server/achievements.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ items: [] });
	return json({ items: await getUncelebrated(locals.user.id) });
};

// The browser sends the achievement IDs it has celebrated: { "ids": ["welcome", ...] }
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const body: unknown = await request.json().catch(() => null);
	const ids =
		typeof body === 'object' && body !== null && 'ids' in body && Array.isArray(body.ids)
			? body.ids.filter((id): id is string => typeof id === 'string').slice(0, 50)
			: [];
	await markCelebrated(locals.user.id, ids);
	return json({ ok: true });
};
