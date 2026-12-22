// The sound challenges, read from src/content/sound-challenges.json. A set is for one tool: the
// sound effect maker ("effect") or the sound lab ("lab"). A challenge is a list of checks on the
// numbers the member has set: how long the sound is, whether its pitch falls, which shape it has.
// To add one, add an entry to the file (see "Add a sound challenge" in the team docs). The build stops
// if an entry is wrong (see scripts/check-content.mjs). A finished challenge is saved like the
// terminal and Python ones (src/lib/server/challenge-progress.ts).
import data from '../content/sound-challenges.json';
import { effectSeconds, type EffectParams } from '#lib/sound-effect.ts';
import { heard, type LabSettings } from '#lib/sound-lab.ts';

// One check. `number` is for a number that must be at least `min` and at most `max`. `one-of` is for
// a choice (a wave shape) that must be one of the listed values. `rises` and `falls` are about the
// pitch of a sound effect. `message` is what the member reads when the check fails.
export type SoundCheck =
	| { what: 'number'; of: string; min?: number; max?: number; message: string }
	| { what: 'one-of'; of: string; is: (string | number)[]; message: string }
	| { what: 'rises' | 'falls'; message: string };

export type SoundChallenge = {
	id: string;
	title: string;
	task: string;
	hint: string;
	// Which sliders to use, shown with the task
	where: string;
	// What the member has just learned, shown when the sound passes
	learned: string;
	checks: SoundCheck[];
};

export type SoundTool = 'effect' | 'lab';

export type SoundSet = {
	id: string;
	tool: SoundTool;
	title: string;
	icon: string;
	intro: string;
	challenges: SoundChallenge[];
};

export const SOUND_SETS = data.sets as SoundSet[];

// The set with this ID, or undefined if there is none
export function findSoundSet(id: string): SoundSet | undefined {
	return SOUND_SETS.find((set) => set.id === id);
}

// What the member has made, as the numbers and choices a check can look at
export type SoundSubject =
	{ tool: 'effect'; effect: EffectParams } | { tool: 'lab'; lab: LabSettings };

// The numbers a check can name, for each tool (see the "of" in the data file)
function valuesOf(subject: SoundSubject): Record<string, number | string> {
	if (subject.tool === 'effect')
		return { ...subject.effect, seconds: effectSeconds(subject.effect) };
	const ear = heard(subject.lab);
	return { ...subject.lab, heardFrequency: ear.frequency, heardSeconds: ear.seconds };
}

// Does the pitch go up or down? The slide and the jump decide.
function pitchMoves(effect: EffectParams): { up: boolean; down: boolean } {
	return {
		up: effect.slide > 0 || effect.pitchJump > 0,
		down: effect.slide < 0 || effect.pitchJump < 0
	};
}

// What is wrong with what the member made, in a sentence for them, or undefined if every check passes
export function soundProblem(subject: SoundSubject, challenge: SoundChallenge): string | undefined {
	const values = valuesOf(subject);
	for (const check of challenge.checks) {
		if (check.what === 'number') {
			const value = values[check.of];
			if (typeof value !== 'number') return check.message;
			if (check.min !== undefined && value < check.min) return check.message;
			if (check.max !== undefined && value > check.max) return check.message;
		} else if (check.what === 'one-of') {
			const value = values[check.of];
			if (value === undefined || !check.is.includes(value)) return check.message;
		} else if (subject.tool === 'effect') {
			const { up, down } = pitchMoves(subject.effect);
			const fine = check.what === 'rises' ? up && !down : down && !up;
			if (!fine) return check.message;
		}
	}
	return undefined;
}
