// The terminal challenges, read from src/content/challenges.json. To add one, add an entry to that
// file. The build stops if an entry is wrong (see scripts/check-content.mjs).
import data from '../content/challenges.json';
import { isDone } from '#lib/terminal-simulator/index.ts';
import type { Check, TerminalState } from '#lib/terminal-simulator/index.ts';

export type Challenge = {
	id: string;
	title: string;
	hint: string;
	// Counts only once this challenge (an earlier one in the same set) is done
	requires?: string;
	check: Check;
};

export type ChallengeSet = {
	id: string;
	title: string;
	icon: string;
	intro: string;
	challenges: Challenge[];
};

export const CHALLENGE_SETS = data.sets as ChallengeSet[];

// The set with this ID, or undefined if there is none
export function findSet(id: string): ChallengeSet | undefined {
	return CHALLENGE_SETS.find((set) => set.id === id);
}

// The challenges of a set that are done after a command: the ones already done (they stay done even
// if the files change later) plus any that the state now satisfies, in order. A challenge with
// `requires` counts only once the one it names is done. The page and the server (which checks a
// member's commands again before giving a terminal badge) both use this, so they always agree.
export function tickChallenges(set: ChallengeSet, done: string[], state: TerminalState): string[] {
	const now = [...done];
	for (const challenge of set.challenges) {
		if (now.includes(challenge.id)) continue;
		if (challenge.requires && !now.includes(challenge.requires)) continue;
		if (isDone(challenge.check, state)) now.push(challenge.id);
	}
	return now;
}
