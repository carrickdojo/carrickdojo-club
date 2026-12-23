// Songs to start from, so nobody has to face an empty screen. Each one is made fresh when it is
// asked for (every clip is its own), and it is only a start: everything can be changed.
import { STEPS } from '#lib/beat.ts';
import { DRUM_NOTES } from '#lib/midi.ts';
import {
	blankLane,
	SONG_BARS_START,
	starterSong,
	type Clip,
	type SongNote,
	type SongProject
} from '#lib/song.ts';

const note = (step: number, pitch: number, length = 1): SongNote => ({
	step,
	pitch,
	length,
	velocity: 100
});
// A clip that starts at a bar, is `length` bars long and plays `notes` (which cover `bars` bars),
// again and again when it is longer than its notes
const clip = (
	name: string,
	start: number,
	length: number,
	bars: number,
	notes: SongNote[]
): Clip => ({
	name,
	start: start * STEPS,
	length: length * STEPS,
	bars,
	loop: length > bars,
	notes: notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch)
});

export type SongTemplate = {
	id: string;
	label: string;
	// One friendly sentence for the button
	blurb: string;
	build: () => SongProject;
};

const every = (from: number, to: number, by: number): number[] =>
	Array.from({ length: Math.ceil((to - from) / by) }, (_, index) => from + index * by);

// The notes of a chord (or a root) at the steps given
const chordNotes = (pitches: number[], steps: [number, number][], bar = 0): SongNote[] =>
	steps.flatMap(([step, length]) =>
		pitches.map((pitch) => note(bar * STEPS + step, pitch, length))
	);

function make(
	base: Partial<SongProject>,
	lanes: SongProject['lanes'],
	chords: string[]
): SongProject {
	const song = starterSong();
	return {
		...song,
		...base,
		bars: SONG_BARS_START,
		chords,
		sections: [
			{ name: 'Verse', colour: 0, from: 0, to: 3 },
			{ name: 'Chorus', colour: 2, from: 4, to: 7 }
		],
		lanes
	};
}

const rockBeat = (): SongProject => {
	const drums = blankLane('drums');
	drums.clips = [
		clip('Rock beat', 0, SONG_BARS_START, 1, [
			...[0, 8, 10].map((step) => note(step, DRUM_NOTES.kick)),
			...[4, 12].map((step) => note(step, DRUM_NOTES.snare)),
			...every(0, STEPS, 2).map((step) => note(step, DRUM_NOTES['hihat-closed']))
		])
	];
	const crash = blankLane('drums');
	crash.clips = [
		clip('Crash', 0, 1, 1, [note(0, DRUM_NOTES.gong)]),
		clip('Crash', 4, 1, 1, [note(0, DRUM_NOTES.gong)])
	];
	const bass = blankLane('instrument', 'marimba');
	bass.clips = [
		clip('Bass', 0, SONG_BARS_START, 2, [
			...[0, 4, 8, 12].map((step) => note(step, 48, 2)),
			...[0, 4, 8, 12].map((step) => note(STEPS + step, 43, 2))
		])
	];
	return make({ tempo: 110 }, [drums, crash, bass], ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'G']);
};

const CHORDS: Record<string, number[]> = {
	C: [60, 64, 67],
	Am: [57, 60, 64],
	F: [53, 57, 60],
	G: [55, 59, 62]
};
const popChords = (): SongProject => {
	const drums = blankLane('drums');
	drums.clips = [
		clip('Pop beat', 0, SONG_BARS_START, 1, [
			...[0, 8].map((step) => note(step, DRUM_NOTES.kick)),
			...[4, 12].map((step) => note(step, DRUM_NOTES.snare)),
			...every(0, STEPS, 2).map((step) => note(step, DRUM_NOTES['hihat-closed']))
		])
	];
	const piano = blankLane('instrument', 'piano');
	// Four bars of chords, repeated for the other four
	piano.clips = [
		clip(
			'Chords',
			0,
			SONG_BARS_START,
			4,
			['C', 'Am', 'F', 'G'].flatMap((name, bar) =>
				chordNotes(
					CHORDS[name],
					[
						[0, 8],
						[8, 8]
					],
					bar
				)
			)
		)
	];
	return make(
		{ tempo: 100 },
		[drums, blankLane('drums'), piano],
		['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G']
	);
};

// "Twinkle, Twinkle, Little Star", an old tune that belongs to everyone
const phrase = (first: number[], second: number[], last: number): SongNote[] => [
	...first.map((pitch, index) => note(index * 4, pitch, 4)),
	...second.map((pitch, index) => note(STEPS + index * 4, pitch, 4)),
	note(STEPS + second.length * 4, last, 8)
];
const lullaby = (): SongProject => {
	const line1 = phrase([60, 60, 67, 67], [69, 69], 67);
	const line2 = phrase([65, 65, 64, 64], [62, 62], 60);
	const line3 = phrase([67, 67, 65, 65], [64, 64], 62);
	const shifted = (notes: SongNote[], bars: number): SongNote[] =>
		notes.map((one) => ({ ...one, step: one.step + bars * STEPS }));
	const tune = blankLane('instrument', 'glockenspiel');
	tune.clips = [
		clip('Little star', 0, SONG_BARS_START, SONG_BARS_START, [
			...line1,
			...shifted(line2, 2),
			...shifted(line3, 4),
			...shifted(line2, 6)
		])
	];
	const harp = blankLane('instrument', 'harp');
	harp.clips = [
		clip(
			'Harp',
			0,
			SONG_BARS_START,
			1,
			[48, 52, 55, 60].map((pitch, index) => note(index * 4, pitch, 4))
		)
	];
	return make(
		{ tempo: 80 },
		[blankLane('drums'), blankLane('drums'), tune, harp],
		['C', 'C', 'F', 'C', 'C', 'C', 'F', 'C']
	);
};

export const SONG_TEMPLATES: SongTemplate[] = [
	{
		id: 'rock',
		label: 'Rock beat',
		blurb: 'A steady drum beat and a bass line. One clip of each, repeated.',
		build: rockBeat
	},
	{
		id: 'pop',
		label: 'Pop chords',
		blurb: 'A drum beat and four chords on the piano, going round.',
		build: popChords
	},
	{
		id: 'lullaby',
		label: 'Little star',
		blurb: 'A slow, gentle tune on the glockenspiel with a harp underneath.',
		build: lullaby
	}
];
