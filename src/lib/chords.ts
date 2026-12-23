// Chords for Song Maker. A chord is written the way musicians write it: the note it is built on,
// then how it sounds ("C", "Am", "G7", "Fmaj7"). This file turns that into MIDI note numbers, and
// suggests the chords that belong to a key. Plain functions, so they can be tested in node.

// The twelve notes of a keyboard, named with sharps or flats the way they are usually written
export const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const SEMITONE: Record<string, number> = {
	C: 0,
	'C#': 1,
	Db: 1,
	D: 2,
	'D#': 3,
	Eb: 3,
	E: 4,
	F: 5,
	'F#': 6,
	Gb: 6,
	G: 7,
	'G#': 8,
	Ab: 8,
	A: 9,
	'A#': 10,
	Bb: 10,
	B: 11
};

// How a chord sounds: the steps (in semitones) above its root note
export const QUALITIES = [
	{ id: '', label: 'major', steps: [0, 4, 7] },
	{ id: 'm', label: 'minor', steps: [0, 3, 7] },
	{ id: '7', label: 'seventh', steps: [0, 4, 7, 10] },
	{ id: 'm7', label: 'minor seventh', steps: [0, 3, 7, 10] },
	{ id: 'maj7', label: 'major seventh', steps: [0, 4, 7, 11] },
	{ id: 'dim', label: 'diminished', steps: [0, 3, 6] },
	{ id: 'sus4', label: 'suspended', steps: [0, 5, 7] }
] as const;

export type ParsedChord = { root: number; quality: (typeof QUALITIES)[number] };

// Reads "Am", "F#m7", "Bbmaj7" and so on. Anything else is undefined.
export function parseChord(text: string): ParsedChord | undefined {
	const match = /^([A-G][#b]?)(maj7|m7|dim|sus4|m|7)?$/.exec(text.trim());
	if (!match) return undefined;
	const root = SEMITONE[match[1]];
	const quality = QUALITIES.find((item) => item.id === (match[2] ?? ''));
	return root === undefined || !quality ? undefined : { root, quality };
}

export const isChord = (text: string): boolean => parseChord(text) !== undefined;

// The chord written in its usual way (so "Db" and "C#" both come out the same)
export function chordName(chord: ParsedChord): string {
	return `${ROOTS[chord.root]}${chord.quality.id}`;
}

// The MIDI notes of a chord, with the root in the octave of `octave` (C4 is middle C, 60). Nothing
// goes above note 127.
export function chordPitches(text: string, octave: number): number[] {
	const chord = parseChord(text);
	if (!chord) return [];
	const base = 12 * (octave + 1) + chord.root;
	return chord.quality.steps.map((step) => base + step).filter((pitch) => pitch <= 127);
}

// The keys a song can be in (all major), by how many sharps or flats they have. The number is
// negative for flats.
export const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab'] as const;
export type KeyName = (typeof KEYS)[number];
export const KEY_FIFTHS: Record<KeyName, number> = {
	C: 0,
	G: 1,
	D: 2,
	A: 3,
	E: 4,
	B: 5,
	F: -1,
	Bb: -2,
	Eb: -3,
	Ab: -4
};
export const isKey = (value: unknown): value is KeyName =>
	typeof value === 'string' && (KEYS as readonly string[]).includes(value);

// The six chords that sound right together in a key (I ii iii IV V vi), as a starting point
export function chordsInKey(key: KeyName): string[] {
	const tonic = SEMITONE[key];
	const degrees: [number, string][] = [
		[0, ''],
		[2, 'm'],
		[4, 'm'],
		[5, ''],
		[7, ''],
		[9, 'm']
	];
	// A flat key spells its chords with flats and a sharp key with sharps
	const flats = KEY_FIFTHS[key] < 0;
	const names = flats
		? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
		: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
	return degrees.map(([step, quality]) => `${names[(tonic + step) % 12]}${quality}`);
}

// How a chord is put in a bar of 16 steps
export const STAMPS = [
	{ id: 'whole', label: 'Whole bar', help: 'One long chord for the whole bar.' },
	{ id: 'beats', label: 'Every beat', help: 'The chord played short, four times.' },
	{ id: 'arpeggio', label: 'Arpeggio', help: 'The notes of the chord one after another.' }
] as const;
export type StampId = (typeof STAMPS)[number]['id'];

export type StampNote = { step: number; pitch: number; length: number };

// The notes to put in a bar for a chord. Empty if the chord is not one we know.
export function stampChord(text: string, octave: number, how: StampId): StampNote[] {
	const pitches = chordPitches(text, octave);
	if (pitches.length === 0) return [];
	if (how === 'whole') return pitches.map((pitch) => ({ step: 0, pitch, length: 16 }));
	if (how === 'beats')
		return [0, 4, 8, 12].flatMap((step) => pitches.map((pitch) => ({ step, pitch, length: 3 })));
	// One note every two steps, going up through the chord and round again
	return Array.from({ length: 8 }, (_, index) => ({
		step: index * 2,
		pitch: pitches[index % pitches.length],
		length: 2
	}));
}
