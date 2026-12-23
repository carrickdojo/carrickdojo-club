// Turns the notes of a clip into staff notation (sheet music): which note values to write, which
// rests to write between them and which notes are tied together. It only works out WHAT to draw and
// draws nothing: `SheetMusic.svelte` gives these pieces to the VexFlow library, which does the
// drawing.
//
// Everything is in 4/4 time with a bar of 16 steps (a step is a sixteenth note, so a quarter note
// is 4 steps). A few simple rules keep the result easy to read:
//  - Notes are shown one after another. A note that is still sounding when the next one starts is
//    shown cut off where the next one starts. Notes that start together are written as a chord.
//  - A note value never crosses a beat unless it starts on the beat, so a note that is 4 steps long
//    but starts off the beat is written as two notes joined by a tie.
//  - Gaps are filled with rests, written the same way.
//  - Drums have no length of their own: each hit lasts until the next hit, but never past the end
//    of its beat. Hits have their own place on the staff (see `DRUM_POSITIONS`).
//  - The key signature comes from the song's key. Black notes are spelled to suit the key: the usual
//    mix in C (C#, Eb, F#, Ab, Bb), all sharps in a sharp key, all flats in a flat key.
import { STEPS } from '#lib/beat.ts';
import { KEY_FIFTHS, type KeyName } from '#lib/chords.ts';
import type { SongNote } from '#lib/song.ts';

export type Clef = 'treble' | 'bass' | 'percussion';

// One note or rest to write: where it starts, how many steps it lasts, how to spell it for
// VexFlow, and whether it is tied to the piece before it
export type Piece = {
	start: number;
	length: number;
	// VexFlow's name for the note value: "w" whole, "h" half, "q" quarter, "8" eighth, "16" sixteenth
	duration: string;
	dots: number;
	rest: boolean;
	// VexFlow pitch names such as "c#/4" ("g/5/x2" is a drum with an x for a head). Rests have none.
	keys: string[];
	tied: boolean;
	// The notes of this piece that go on from the bar before (tied across the bar line): their names,
	// as in `keys`. Only the first piece of a bar can have these.
	tieIn: string[];
};

// A note of one bar. `tie` marks the part of a long note that goes on from the bar before.
export type SheetNote = SongNote & { tie?: boolean };

// The note values we use, by how many steps they last
const VALUES: Record<number, { duration: string; dots: number }> = {
	16: { duration: 'w', dots: 0 },
	12: { duration: 'h', dots: 1 },
	8: { duration: 'h', dots: 0 },
	6: { duration: 'q', dots: 1 },
	4: { duration: 'q', dots: 0 },
	3: { duration: '8', dots: 1 },
	2: { duration: '8', dots: 0 },
	1: { duration: '16', dots: 0 }
};
const BIGGEST_FIRST = [16, 12, 8, 6, 4, 3, 2, 1];

// Can a note value of `length` steps start at step `at` without crossing a beat it should not?
function fits(at: number, length: number): boolean {
	if (length >= 12) return at === 0;
	if (length === 8) return at % 8 === 0;
	if (length >= 3) return at % 4 === 0;
	if (length === 2) return at % 2 === 0;
	return true;
}

// Cuts a stretch of steps into the note values that write it down: [start, length] for each
export function splitSteps(start: number, length: number): [number, number][] {
	const parts: [number, number][] = [];
	let at = start;
	let left = length;
	while (left > 0) {
		const value = BIGGEST_FIRST.find((one) => one <= left && fits(at, one)) ?? 1;
		parts.push([at, value]);
		at += value;
		left -= value;
	}
	return parts;
}

// ---- pitch names ----
// Black notes: sharps for C# and F#, flats for the others
const NAMES = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
const SHARP_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const FLAT_NAMES = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
// How black notes are spelled: the usual mix in C, all sharps in the sharp keys, all flats in the
// flat keys
export type Spelling = 'mixed' | 'sharp' | 'flat';
export function spellingOf(key: KeyName): Spelling {
	if (key === 'C') return 'mixed';
	return ['G', 'D', 'A', 'E', 'B'].includes(key) ? 'sharp' : 'flat';
}
const NAME_LISTS: Record<Spelling, string[]> = {
	mixed: NAMES,
	sharp: SHARP_NAMES,
	flat: FLAT_NAMES
};
// "c#/4" for a MIDI pitch (60 is "c/4", middle C)
export function pitchKey(pitch: number, spelling: Spelling = 'mixed'): string {
	return `${NAME_LISTS[spelling][pitch % 12]}/${Math.floor(pitch / 12) - 1}`;
}

// Where each drum goes on the staff, by its General MIDI drum number (see `DRUM_NOTES` in
// `midi.ts`). Low drums sit low, cymbals and shakers high with an x for a head, as in drum music.
const DRUM_POSITIONS: Record<number, string> = {
	36: 'f/4', // kick
	37: 'c/5/x2', // cajon (side stick)
	38: 'c/5', // snare
	39: 'd/5/x2', // clap
	42: 'g/5/x2', // closed hi-hat
	45: 'a/4', // frame drum (low tom)
	46: 'a/5/x2', // open hi-hat
	54: 'f/5/x2', // tambourine
	56: 'e/5/x2', // cowbell
	57: 'b/5/x2', // gong
	60: 'e/5', // bongo
	62: 'b/4', // darbuka
	63: 'd/5', // conga
	70: 'e/4/x2', // shaker
	73: 'd/4/x2', // guiro
	75: 'g/4/x2', // claves
	76: 'a/4/x2', // woodblock
	81: 'c/6/x2' // triangle
};
export const drumKey = (pitch: number): string => DRUM_POSITIONS[pitch] ?? 'b/4';

// Treble clef for most tunes, bass clef when the clip lives below middle C
export function clefFor(notes: SongNote[], drums: boolean): Clef {
	if (drums) return 'percussion';
	if (notes.length === 0) return 'treble';
	const average = notes.reduce((total, note) => total + note.pitch, 0) / notes.length;
	return average < 55 ? 'bass' : 'treble';
}

// The pieces that write down one bar. They always add up to a whole bar (16 steps), starting
// with the first step.
export function barPieces(
	notes: SheetNote[],
	drums: boolean,
	spelling: Spelling = 'mixed'
): Piece[] {
	// Who starts when
	const starts = new Map<number, SheetNote[]>();
	for (const note of notes) {
		if (note.step < 0 || note.step >= STEPS) continue;
		starts.set(note.step, [...(starts.get(note.step) ?? []), note]);
	}
	const steps = [...starts.keys()].sort((a, b) => a - b);

	const pieces: Piece[] = [];
	const addRest = (from: number, to: number): void => {
		for (const [start, length] of splitSteps(from, to - from)) {
			pieces.push({
				start,
				length,
				...VALUES[length],
				rest: true,
				keys: [],
				tied: false,
				tieIn: []
			});
		}
	};
	let at = 0;
	steps.forEach((step, index) => {
		const here = starts.get(step) ?? [];
		const next = steps[index + 1] ?? STEPS;
		addRest(at, step);
		// How long to write it: the shortest note of a chord, never past the next start. A drum hit
		// lasts until the next hit, but not past the end of its beat.
		const wanted = drums
			? Math.min(next - step, 4 - (step % 4))
			: Math.min(...here.map((note) => note.length));
		const length = Math.max(1, Math.min(wanted, next - step));
		const nameOf = (note: SongNote): string =>
			drums ? drumKey(note.pitch) : pitchKey(note.pitch, spelling);
		const keys = [...new Set(here.map(nameOf))];
		const tieIn = drums ? [] : [...new Set(here.filter((note) => note.tie).map(nameOf))];
		// A chord is written from the lowest note up
		if (!drums) keys.sort((a, b) => pitchOfKey(a) - pitchOfKey(b));
		splitSteps(step, length).forEach(([start, part], partIndex) => {
			pieces.push({
				start,
				length: part,
				...VALUES[part],
				rest: false,
				keys,
				tied: partIndex > 0,
				tieIn: partIndex === 0 ? tieIn : []
			});
		});
		at = step + length;
	});
	addRest(at, STEPS);
	return pieces;
}

// Cuts notes (steps counted from the start of the first bar) into bars. A note that goes past the end
// of a bar goes on in the next bar with `tie` set, so the sheet can write it as a tied note. Parts
// past the last bar are left out. Not for drums: a drum hit has no length on the staff.
export function splitIntoBars(notes: SongNote[], bars: number): SheetNote[][] {
	const result: SheetNote[][] = Array.from({ length: bars }, () => []);
	for (const note of notes) {
		let bar = Math.floor(note.step / STEPS);
		let step = note.step % STEPS;
		let left = Math.max(1, note.length);
		let tie = false;
		while (left > 0 && bar >= 0 && bar < bars) {
			const length = Math.min(left, STEPS - step);
			result[bar].push({ ...note, step, length, ...(tie ? { tie: true } : {}) });
			left -= length;
			bar += 1;
			step = 0;
			tie = true;
		}
	}
	return result;
}

// A rest written over a stretch of time: notes that start in it are taken away, and a note that
// started before it is cut short where the rest starts. Steps count from the start of the clip.
export function restOn(notes: SongNote[], at: number, length: number): SongNote[] {
	const end = at + Math.max(1, length);
	return notes
		.filter((note) => note.step < at || note.step >= end)
		.map((note) =>
			note.step < at && note.step + note.length > at
				? { ...note, length: at - note.step }
				: { ...note }
		);
}

// The MIDI pitch of a name made by `pitchKey` (used to order a chord)
function pitchOfKey(key: string): number {
	const [name, octave] = key.split('/');
	const index = [NAMES, SHARP_NAMES, FLAT_NAMES]
		.map((list) => list.indexOf(name))
		.find((i) => i >= 0);
	return (index ?? 0) + (Number(octave) + 1) * 12;
}

// ---- writing notes by pressing the staff ----
// How a press on the staff becomes a note. These are plain functions (tested in node): the sheet
// reports where the press was, and these work out the step and the pitch.

// How a note is spelled when it is placed: from the key (auto), or one chosen by the player
export type Accidental = 'auto' | 'sharp' | 'flat' | 'natural';

// The note values the player can choose, and how many steps each lasts
export const NOTE_VALUES = [
	{ id: 'w', label: 'Whole', steps: 16 },
	{ id: 'h', label: 'Half', steps: 8 },
	{ id: 'q', label: 'Quarter', steps: 4 },
	{ id: '8', label: 'Eighth', steps: 2 },
	{ id: '16', label: 'Sixteenth', steps: 1 }
] as const;
export type NoteValueId = (typeof NOTE_VALUES)[number]['id'];
export function stepsOf(value: NoteValueId, dotted: boolean): number {
	const steps = NOTE_VALUES.find((item) => item.id === value)?.steps ?? 4;
	// A dot adds half again (a dotted sixteenth would be a step and a half, so it stays one step)
	return dotted && steps > 1 ? steps + steps / 2 : steps;
}

// The line spacing of every staff we draw (VexFlow's default), in pixels
export const LINE_SPACING = 10;

// Where a press is on the staff, counted in half spaces down from the top line (0 is the top line,
// 1 the first space, 2 the second line and so on; negative is above the staff)
export function staffPosition(y: number, lineTop: number): number {
	return Math.max(-8, Math.min(16, Math.round((y - lineTop) / (LINE_SPACING / 2))));
}

// The note letter and octave of the top line, as a count of steps up the white notes (C0 is 0, D0 is
// 1, C1 is 7). The top line of the treble clef is F5, of the bass clef A3.
const TOP_LINE: Record<Clef, number> = { treble: 38, bass: 26, percussion: 38 };
const LETTER_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // B E A D G C F

// How far a key moves a note letter: +1 for a letter the key sharpens, -1 for one it flattens
function keyShift(letter: number, key: KeyName): number {
	const fifths = KEY_FIFTHS[key];
	if (fifths > 0 && SHARP_ORDER.slice(0, fifths).includes(letter)) return 1;
	if (fifths < 0 && FLAT_ORDER.slice(0, -fifths).includes(letter)) return -1;
	return 0;
}

// The MIDI pitch of the note at a place on the staff. A line or space means the note of the key
// (an F on a G major staff is F sharp) unless the player chose sharp, flat or natural.
export function pitchAtPosition(
	clef: Clef,
	position: number,
	key: KeyName,
	accidental: Accidental = 'auto'
): number | undefined {
	const white = TOP_LINE[clef] - position;
	const letter = ((white % 7) + 7) % 7;
	const octave = Math.floor(white / 7);
	const shift =
		accidental === 'sharp'
			? 1
			: accidental === 'flat'
				? -1
				: accidental === 'natural'
					? 0
					: keyShift(letter, key);
	const pitch = 12 * (octave + 1) + LETTER_SEMITONES[letter] + shift;
	return pitch >= 0 && pitch <= 127 ? pitch : undefined;
}

// The drum nearest to a place on the staff, by where each drum is written (see `DRUM_POSITIONS`)
export function drumAtPosition(position: number, available?: number[]): number {
	const wanted = TOP_LINE.percussion - position;
	let best = 36;
	let distance = Infinity;
	for (const [drum, key] of Object.entries(DRUM_POSITIONS)) {
		if (available && !available.includes(Number(drum))) continue;
		const [name, octave] = key.split('/');
		const white = Number(octave) * 7 + 'cdefgab'.indexOf(name);
		if (Math.abs(white - wanted) < distance) {
			distance = Math.abs(white - wanted);
			best = Number(drum);
		}
	}
	return best;
}

// The step of a bar (0 to 15) that a press along the staff means. `anchors` are where the notes and
// rests of the bar start on the page and the step each one is: a staff spaces its notes by how they
// look, not evenly, so the press is placed between its neighbours. `snap` is the grid to keep to
// (a quarter note snaps to 4).
export function stepAtX(
	x: number,
	anchors: { x: number; start: number }[],
	noteStart: number,
	noteEnd: number,
	snap: number
): number {
	const points = [{ x: noteStart, start: 0 }, ...anchors, { x: noteEnd, start: STEPS }].sort(
		(a, b) => a.x - b.x || a.start - b.start
	);
	let at = 0;
	for (let index = 0; index < points.length - 1; index++) {
		const [from, to] = [points[index], points[index + 1]];
		if (x >= from.x && x <= to.x) {
			const span = to.x - from.x;
			at = span > 0 ? from.start + ((to.start - from.start) * (x - from.x)) / span : from.start;
			break;
		}
		if (index === points.length - 2) at = x < noteStart ? 0 : STEPS;
	}
	const grid = Math.max(1, snap);
	return Math.max(
		0,
		Math.min(Math.floor((STEPS - 1) / grid) * grid, Math.floor(at / grid + 0.5) * grid)
	);
}
