// The sound challenges, read from src/content/sound-challenges.json. A set is for one tool: the
// sound effect maker ("effect"), the sound lab ("lab"), the beat maker ("beat") or Song Maker ("song"). A challenge is a list of checks on the
// numbers the member has set: how long the sound is, whether its pitch falls, which shape it has.
// To add one, add an entry to the file (see "Add a sound challenge" in the team docs). The build stops
// if an entry is wrong (see scripts/check-content.mjs). A finished challenge is saved like the
// terminal and Python ones (src/lib/server/challenge-progress.ts).
import { countHits, DRUMS, STEPS, type BeatProject } from '#lib/beat.ts';
import { barNotes, type SongProject } from '#lib/song.ts';
import data from '../content/sound-challenges.json';
import { effectSeconds, type EffectParams } from '#lib/sound-effect.ts';
import { heard, type LabSettings } from '#lib/sound-lab.ts';

// One check. `number` is for a number that must be at least `min` and at most `max`. `one-of` is for
// a choice (a wave shape) that must be one of the listed values. `rises` and `falls` are about the
// pitch of a sound effect. `message` is what the member reads when the check fails.
export type SoundCheck =
	| { what: 'number'; of: string; min?: number; max?: number; message: string }
	| { what: 'one-of'; of: string; is: (string | number)[]; message: string }
	| { what: 'rises' | 'falls'; message: string }
	// A drum is switched on at every listed step (0 is the first square) of the first pattern. With
	// `only` it must be off everywhere else. This is for the beat tool.
	| { what: 'drum-on'; drum: string; steps: number[]; only?: boolean; message: string }
	// Song Maker: one lane of this kind ("drums" or "instrument") has notes in every bar of `bars`
	// (0 is the first bar) and none in the bars of `empty`.
	| {
			what: 'lane-clip';
			lane: 'drums' | 'instrument';
			bars: number[];
			empty?: number[];
			message: string;
	  };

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

export type SoundTool = 'effect' | 'lab' | 'beat' | 'song';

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
	| { tool: 'effect'; effect: EffectParams }
	| { tool: 'lab'; lab: LabSettings }
	| { tool: 'beat'; beat: BeatProject }
	| { tool: 'song'; song: SongProject };

// The numbers a check can name for a beat: the tempo and swing, how many tracks and patterns there
// are, the length of the song, the squares switched on in the note rows ("notes") and in all rows
// ("hits")
function beatValues(beat: BeatProject): Record<string, number> {
	return {
		tempo: beat.tempo,
		swing: beat.swing,
		tracks: beat.tracks.length,
		patterns: beat.patterns.length,
		song: beat.song.length,
		notes: beat.patterns.reduce(
			(total, pattern) =>
				total + pattern.notes.flat().reduce((sum, row) => sum + (row.match(/1/g)?.length ?? 0), 0),
			0
		),
		hits: countHits(beat)
	};
}

// The numbers a check can name for a song: the tempo, swing and length, how many instrument lanes
// there are, how many lanes have any notes on the timeline ("activeLanes"), how many bars have a
// note in any lane ("filledBars"), the most bars of one lane that have exactly the same notes
// ("reuse": a bar that was copied, or a clip that loops) and the notes on the timeline ("notes")
function songValues(song: SongProject): Record<string, number> {
	const notesIn = (lane: SongProject['lanes'][number], bar: number): number => {
		return barNotes(lane, bar).length;
	};
	const bars = Array.from({ length: song.bars }, (_, bar) => bar);
	return {
		tempo: song.tempo,
		swing: song.swing,
		bars: song.bars,
		instrumentLanes: song.lanes.filter((lane) => lane.kind === 'instrument').length,
		activeLanes: song.lanes.filter((lane) => bars.some((bar) => notesIn(lane, bar) > 0)).length,
		filledBars: bars.filter((bar) => song.lanes.some((lane) => notesIn(lane, bar) > 0)).length,
		reuse: Math.max(
			0,
			...song.lanes.map((lane) => {
				// How many bars of the lane have each set of notes (empty bars do not count)
				const counts: Record<string, number> = {};
				for (let bar = 0; bar < song.bars; bar += 1) {
					const notes = barNotes(lane, bar);
					if (notes.length === 0) continue;
					const key = JSON.stringify(notes);
					counts[key] = (counts[key] ?? 0) + 1;
				}
				return Math.max(0, ...Object.values(counts));
			})
		),
		notes: song.lanes.reduce(
			(total, lane) => total + bars.reduce((sum, bar) => sum + notesIn(lane, bar), 0),
			0
		)
	};
}

// Does one lane of this kind have notes in the `bars` and none in the `empty` bars?
function laneHasClips(
	song: SongProject,
	check: { lane: 'drums' | 'instrument'; bars: number[]; empty?: number[] }
): boolean {
	const notesIn = (lane: SongProject['lanes'][number], bar: number): number => {
		return barNotes(lane, bar).length;
	};
	return song.lanes.some(
		(lane) =>
			lane.kind === check.lane &&
			check.bars.every((bar) => bar < song.bars && notesIn(lane, bar) > 0) &&
			(check.empty ?? []).every((bar) => notesIn(lane, bar) === 0)
	);
}

// Is this drum on at the listed steps of the first pattern (and nowhere else, with `only`)?
function drumIsOn(
	beat: BeatProject,
	check: { drum: string; steps: number[]; only?: boolean }
): boolean {
	const row = beat.patterns[0]?.drums[check.drum] ?? '';
	for (let step = 0; step < STEPS; step++) {
		const on = row[step] === '1';
		if (check.steps.includes(step) ? !on : check.only && on) return false;
	}
	return DRUMS.some((drum) => drum.id === check.drum);
}

// The numbers a check can name, for each tool (see the "of" in the data file)
function valuesOf(subject: SoundSubject): Record<string, number | string> {
	if (subject.tool === 'effect')
		return { ...subject.effect, seconds: effectSeconds(subject.effect) };
	if (subject.tool === 'beat') return beatValues(subject.beat);
	if (subject.tool === 'song') return songValues(subject.song);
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
		} else if (check.what === 'lane-clip') {
			if (subject.tool !== 'song' || !laneHasClips(subject.song, check)) return check.message;
		} else if (check.what === 'drum-on') {
			if (subject.tool !== 'beat' || !drumIsOn(subject.beat, check)) return check.message;
		} else if (subject.tool === 'effect') {
			const { up, down } = pitchMoves(subject.effect);
			const fine = check.what === 'rises' ? up && !down : down && !up;
			if (!fine) return check.message;
		}
	}
	return undefined;
}
