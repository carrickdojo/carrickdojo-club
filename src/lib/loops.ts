// Ready-made loops for Song Maker: short pieces (drums, a bass line, chords, a tune) that are all in
// C major and have no speed of their own, so any of them sounds right with any other, at any speed
// the song has. A loop is added to a lane as a clip that repeats to the end of the song. It is only a
// start: the clip is its own, and everything in it can be changed.
import { STEPS } from '#lib/beat.ts';
import { dropClip } from '#lib/clip-edit.ts';
import { DRUM_NOTES } from '#lib/midi.ts';
import type { Clip, Lane, SongNote } from '#lib/song.ts';

export const LOOP_CATEGORIES = [
	{ id: 'drums', label: 'Drums', help: 'The beat. Every song starts here.' },
	{ id: 'bass', label: 'Bass', help: 'The low notes that hold the beat and the chords together.' },
	{ id: 'chords', label: 'Chords', help: 'Notes played together. They give the song its mood.' },
	{ id: 'tunes', label: 'Tunes', help: 'A melody you can hum.' }
] as const;
export type LoopCategory = (typeof LOOP_CATEGORIES)[number]['id'];

export type Loop = {
	id: string;
	name: string;
	// One short sentence about how it sounds
	hint: string;
	category: LoopCategory;
	// The instrument it needs (not for drums)
	instrument?: string;
	// How many bars its notes cover
	bars: number;
	notes: SongNote[];
};

const note = (step: number, pitch: number, length = 1, velocity = 100): SongNote => ({
	step,
	pitch,
	length,
	velocity
});
const drum = (id: string, steps: number[], velocity = 100): SongNote[] =>
	steps.map((step) => note(step, DRUM_NOTES[id], 1, velocity));
const every = (by: number, from = 0, to = STEPS): number[] =>
	Array.from({ length: Math.ceil((to - from) / by) }, (_, index) => from + index * by);
const sorted = (notes: SongNote[]): SongNote[] =>
	notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);

// The chords used by the chord and bass loops: the notes of each, and its low root note
const CHORDS: Record<string, { notes: number[]; root: number }> = {
	C: { notes: [60, 64, 67], root: 48 },
	Am: { notes: [57, 60, 64], root: 45 },
	F: { notes: [53, 57, 60], root: 41 },
	G: { notes: [55, 59, 62], root: 43 }
};
// One bar for each chord of a four-chord song
const perBar = (names: string[], bar: (name: string, at: number) => SongNote[]): SongNote[] =>
	sorted(names.flatMap((name, index) => bar(name, index * STEPS)));

const HAPPY = ['C', 'Am', 'F', 'G'];
const MOODY = ['Am', 'F', 'C', 'G'];
const STEADY = ['C', 'F', 'C', 'G'];

const together = (names: string[]): SongNote[] =>
	perBar(names, (name, at) =>
		[0, 8].flatMap((step) => CHORDS[name].notes.map((pitch) => note(at + step, pitch, 8, 90)))
	);
const rising = (names: string[]): SongNote[] =>
	perBar(names, (name, at) => {
		const [low, middle, high] = CHORDS[name].notes;
		return [low, middle, high, middle].map((pitch, index) =>
			note(at + index * 4, pitch - 12, 4, 85)
		);
	});
const roots = (names: string[], shape: (root: number, at: number) => SongNote[]): SongNote[] =>
	perBar(names, (name, at) => shape(CHORDS[name].root, at));

// "Ode to Joy", an old tune that belongs to everyone
const ODE: [number, number][] = [
	[64, 4],
	[64, 4],
	[65, 4],
	[67, 4],
	[67, 4],
	[65, 4],
	[64, 4],
	[62, 4],
	[60, 4],
	[60, 4],
	[62, 4],
	[64, 4],
	[64, 6],
	[62, 2],
	[62, 8]
];
// "Twinkle, Twinkle, Little Star", another
const STAR: [number, number][] = [
	...[60, 60, 67, 67, 69, 69].map((pitch): [number, number] => [pitch, 4]),
	[67, 8],
	...[65, 65, 64, 64, 62, 62].map((pitch): [number, number] => [pitch, 4]),
	[60, 8]
];
// Notes that follow each other, each lasting what it says
const melody = (tune: [number, number][], velocity = 100): SongNote[] => {
	let step = 0;
	return tune.map(([pitch, length]) => {
		const made = note(step, pitch, length, velocity);
		step += length;
		return made;
	});
};

export const LOOPS: Loop[] = [
	{
		id: 'drums-rock',
		name: 'Rock beat',
		hint: 'Strong and steady.',
		category: 'drums',
		bars: 1,
		notes: sorted([
			...drum('kick', [0, 8, 10]),
			...drum('snare', [4, 12]),
			...drum('hihat-closed', every(2))
		])
	},
	{
		id: 'drums-four',
		name: 'Dance beat',
		hint: 'A thump on every beat.',
		category: 'drums',
		bars: 1,
		notes: sorted([
			...drum('kick', [0, 4, 8, 12]),
			...drum('clap', [4, 12]),
			...drum('hihat-open', [2, 6, 10, 14], 80)
		])
	},
	{
		id: 'drums-hiphop',
		name: 'Laid back',
		hint: 'Slow and heavy.',
		category: 'drums',
		bars: 1,
		notes: sorted([
			...drum('kick', [0, 7, 10]),
			...drum('snare', [4, 12]),
			...drum('hihat-closed', every(2), 75)
		])
	},
	{
		id: 'drums-gentle',
		name: 'Gentle',
		hint: 'Soft and quiet.',
		category: 'drums',
		bars: 1,
		notes: sorted([
			...drum('kick', [0, 10], 80),
			...drum('cajon', [4, 12], 70),
			...drum('shaker', every(2), 60)
		])
	},
	{
		id: 'drums-latin',
		name: 'Latin',
		hint: 'Bouncy, with hand drums.',
		category: 'drums',
		bars: 1,
		notes: sorted([
			...drum('conga', [0, 3, 6, 8, 11]),
			...drum('claves', [0, 3, 6, 10, 12], 85),
			...drum('shaker', every(2), 60)
		])
	},
	{
		id: 'bass-steady',
		name: 'Steady',
		hint: 'One note on every beat.',
		category: 'bass',
		instrument: 'marimba',
		bars: 4,
		notes: roots(HAPPY, (root, at) => [0, 4, 8, 12].map((step) => note(at + step, root, 2)))
	},
	{
		id: 'bass-bouncy',
		name: 'Bouncy',
		hint: 'Jumps up and down.',
		category: 'bass',
		instrument: 'marimba',
		bars: 4,
		notes: roots(HAPPY, (root, at) => [
			note(at, root, 3),
			note(at + 6, root + 12, 2),
			note(at + 8, root, 3),
			note(at + 14, root + 12, 2)
		])
	},
	{
		id: 'bass-long',
		name: 'Long notes',
		hint: 'One slow note a bar.',
		category: 'bass',
		instrument: 'marimba',
		bars: 4,
		notes: roots(HAPPY, (root, at) => [note(at, root, STEPS)])
	},
	{
		id: 'bass-guitar',
		name: 'Bass guitar',
		hint: 'Rock and roll eighths.',
		category: 'bass',
		instrument: 'electric-bass',
		bars: 4,
		notes: roots(HAPPY, (root, at) =>
			[0, 2, 4, 6, 8, 10, 12, 14].map((step) => note(at + step, root, 2, 95))
		)
	},
	{
		id: 'chords-happy',
		name: 'Happy',
		hint: 'Bright and sunny.',
		category: 'chords',
		instrument: 'piano',
		bars: 4,
		notes: together(HAPPY)
	},
	{
		id: 'chords-moody',
		name: 'Moody',
		hint: 'A little sad and dreamy.',
		category: 'chords',
		instrument: 'piano',
		bars: 4,
		notes: together(MOODY)
	},
	{
		id: 'chords-steady',
		name: 'Simple',
		hint: 'Three easy chords.',
		category: 'chords',
		instrument: 'piano',
		bars: 4,
		notes: together(STEADY)
	},
	{
		id: 'chords-harp',
		name: 'Harp ripples',
		hint: 'Notes climbing one by one.',
		category: 'chords',
		instrument: 'harp',
		bars: 4,
		notes: rising(HAPPY)
	},
	{
		id: 'chords-campfire',
		name: 'Campfire strum',
		hint: 'Strummed on an acoustic guitar.',
		category: 'chords',
		instrument: 'acoustic-guitar',
		bars: 4,
		notes: perBar(HAPPY, (name, at) =>
			[
				[0, 4],
				[4, 2],
				[6, 4],
				[12, 2],
				[14, 2]
			].flatMap(([step, length]) =>
				CHORDS[name].notes.map((pitch) => note(at + step, pitch, length, step === 0 ? 100 : 80))
			)
		)
	},
	{
		id: 'chords-power',
		name: 'Power chords',
		hint: 'Big and loud, on a rock guitar.',
		category: 'chords',
		instrument: 'rock-guitar',
		bars: 4,
		notes: roots(HAPPY, (root, at) =>
			[0, 4, 8, 12].flatMap((step) =>
				[root + 12, root + 19, root + 24].map((pitch) => note(at + step, pitch, 4, 100))
			)
		)
	},
	{
		id: 'tune-star',
		name: 'Little star',
		hint: 'Twinkle, twinkle.',
		category: 'tunes',
		instrument: 'glockenspiel',
		bars: 4,
		notes: melody(STAR)
	},
	{
		id: 'tune-joy',
		name: 'Ode to Joy',
		hint: 'A famous tune by Beethoven.',
		category: 'tunes',
		instrument: 'piano',
		bars: 4,
		notes: melody(ODE)
	},
	{
		id: 'tune-riff',
		name: 'Happy riff',
		hint: 'Short and catchy.',
		category: 'tunes',
		instrument: 'xylophone',
		bars: 2,
		notes: sorted(
			(
				[
					[0, 60, 2],
					[2, 62, 2],
					[4, 64, 2],
					[6, 67, 4],
					[10, 64, 2],
					[12, 62, 2],
					[16, 60, 2],
					[18, 64, 2],
					[20, 67, 2],
					[22, 69, 4],
					[26, 67, 2],
					[28, 64, 4]
				] as [number, number, number][]
			).map(([step, pitch, length]) => note(step, pitch, length, 95))
		)
	}
];

export const loopById = (id: string): Loop | undefined => LOOPS.find((one) => one.id === id);

// A loop made into a clip that starts at `startBar` and goes on to the end of the song, playing its
// notes again and again
export function loopToClip(loop: Loop, startBar: number, songBars: number): Clip | undefined {
	if (startBar < 0 || startBar >= songBars) return undefined;
	const length = (songBars - startBar) * STEPS;
	return {
		start: startBar * STEPS,
		length,
		bars: loop.bars,
		loop: length > loop.bars * STEPS,
		notes: loop.notes.map((one) => ({ ...one })),
		name: loop.name
	};
}

// Puts a loop on a lane from `startBar` to the end of the song, over whatever is there. Returns false
// (and changes nothing) when the loop does not fit that kind of lane or the bar is not in the song.
export function addLoopToLane(lane: Lane, loop: Loop, startBar: number, songBars: number): boolean {
	if ((loop.category === 'drums') !== (lane.kind === 'drums')) return false;
	const clip = loopToClip(loop, startBar, songBars);
	if (!clip) return false;
	return dropClip(lane, clip, clip.start, songBars * STEPS);
}

// Which lane a loop should go on: a drums loop goes on the first drums lane with nothing in it (or
// the first one), another loop on the first instrument lane with nothing in it. `undefined` means
// every lane of its kind is busy and a new one is needed (for an instrument loop) or the first
// drums lane is used (for a drums loop, which never needs a new lane).
export function laneFor(lanes: Lane[], loop: Loop): number | undefined {
	const kind = loop.category === 'drums' ? 'drums' : 'instrument';
	const candidates = lanes
		.map((lane, index) => ({ lane, index }))
		.filter((one) => one.lane.kind === kind);
	const empty = candidates.find((one) => one.lane.clips.length === 0);
	if (empty) return empty.index;
	return kind === 'drums' ? candidates[0]?.index : undefined;
}
