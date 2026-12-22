// A signed-in member's finished challenges.
//
// GET /api/challenges?set=<set id>   gives { done: [challenge ids] } for a terminal, Python or sound set.
// POST /api/challenges               { set, challenge } says a Python or sound challenge is finished.
//
// The terminal challenges are checked here on the server, by replaying the commands (see
// terminal-badges). A Python program or a sound runs in the member's browser, so the site cannot
// check it again: it takes the member's word. That is fine for a club (a tick only unlocks a badge
// for the member themselves), and it is why nothing here is ever used to compare members. Finishing
// every challenge of a Python set gives its achievement (`python-set-<set id>` in achievements.json),
// and of a sound set `sound-set-<set id>`.
// Like the other account calls it is "not found" while accounts are off (see hooks.server.ts).
import { error, json } from '@sveltejs/kit';
import { findSet } from '#lib/challenges.ts';
import { findPythonSet } from '#lib/python-challenges.ts';
import { findSoundSet } from '#lib/sound-challenges.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { getDoneChallenges, saveDoneChallenges } from '#lib/server/challenge-progress.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const setId = url.searchParams.get('set') ?? '';
	if (!findSet(setId) && !findPythonSet(setId) && !findSoundSet(setId)) error(404, 'No such set');
	const done = await getDoneChallenges(locals.user.id, [setId]);
	return json({ done: done.get(setId) ?? [] });
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const body: unknown = await request.json().catch(() => null);
	const setId = typeof body === 'object' && body !== null && 'set' in body ? body.set : undefined;
	const challengeId =
		typeof body === 'object' && body !== null && 'challenge' in body ? body.challenge : undefined;
	const python = typeof setId === 'string' ? findPythonSet(setId) : undefined;
	const sounds = typeof setId === 'string' ? findSoundSet(setId) : undefined;
	const set = python ?? sounds;
	if (!set || !set.challenges.some((challenge) => challenge.id === challengeId))
		error(400, 'Not a Python or sound challenge');

	await saveDoneChallenges(locals.user.id, set.id, [challengeId as string]);
	const done = (await getDoneChallenges(locals.user.id, [set.id])).get(set.id) ?? [];
	if (set.challenges.every((challenge) => done.includes(challenge.id)))
		await awardAuto(locals.user.id, `${python ? 'python' : 'sound'}-set-${set.id}`);
	return json({ done });
};
