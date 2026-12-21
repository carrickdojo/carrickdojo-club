// Gives a signed-in member the terminal achievements they have earned in the terminal simulator.
// The browser sends the commands they typed ({ "commands": ["pwd", "ls", ...] }). We never trust a
// tick from the browser: the commands are run again here in a fresh simulator (the same engine, which
// touches no real files and runs no real programs) and the challenges are checked on the result, so
// the only way to a badge is to type the commands. The finished challenges are saved too (see
// challenge-progress.ts), and a set finished over several visits still counts. The triggers it can give, which the achievements
// in src/content/achievements.json name in `auto`: `terminal-run` (any command),
// `terminal-<challenge id>`, `terminal-set-<set id>` (every challenge of a set), `terminal-install`
// (installed a program with apt) and `terminal-legend` (all sets and an install). Like the other
// account calls it is "not found" while accounts are off (see hooks.server.ts).
import { error, json } from '@sveltejs/kit';
import { CHALLENGE_SETS, tickChallenges } from '#lib/challenges.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { getDoneChallenges, saveDoneChallenges } from '#lib/server/challenge-progress.ts';
import { createTerminal, newState } from '#lib/terminal-simulator/index.ts';
import type { RequestHandler } from './$types';

const MAX_COMMANDS = 300;
const MAX_LENGTH = 300;

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'Sign in first');
	const body: unknown = await request.json().catch(() => null);
	const list = typeof body === 'object' && body !== null && 'commands' in body ? body.commands : [];
	if (
		!Array.isArray(list) ||
		list.length > MAX_COMMANDS ||
		!list.every((line): line is string => typeof line === 'string' && line.length <= MAX_LENGTH)
	)
		error(400, 'Not a list of commands');

	// What the member finished before (saved), then what these commands finish as well. A set can be
	// finished over several visits, so its badge counts the saved ticks too.
	const saved = await getDoneChallenges(
		locals.user.id,
		CHALLENGE_SETS.map((set) => set.id)
	);
	const terminal = createTerminal();
	const done = new Map<string, string[]>(
		CHALLENGE_SETS.map((set) => [set.id, saved.get(set.id) ?? []])
	);
	for (const line of list) {
		terminal.run(line);
		const state = terminal.getState();
		for (const set of CHALLENGE_SETS)
			done.set(set.id, tickChallenges(set, done.get(set.id) ?? [], state));
	}

	const triggers: string[] = [];
	if (list.length > 0) triggers.push('terminal-run');
	let everySet = CHALLENGE_SETS.length > 0;
	for (const set of CHALLENGE_SETS) {
		const finished = done.get(set.id) ?? [];
		for (const id of finished) triggers.push(`terminal-${id}`);
		if (finished.length === set.challenges.length) triggers.push(`terminal-set-${set.id}`);
		else everySet = false;
	}
	const start = newState().installed;
	const installed = terminal.getState().installed.some((name) => !start.includes(name));
	if (installed) triggers.push('terminal-install');
	if (everySet && installed) triggers.push('terminal-legend');

	// Keep the ticks, so they are still there next time
	for (const set of CHALLENGE_SETS)
		await saveDoneChallenges(locals.user.id, set.id, done.get(set.id) ?? []);
	for (const trigger of triggers) await awardAuto(locals.user.id, trigger);
	return json({ ok: true });
};
