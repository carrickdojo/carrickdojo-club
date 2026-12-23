// Changes you can make to a whole clip at once: play it backwards, turn it upside down, move it up,
// down, earlier or later. Each one is a plain function: it is given a list of notes and gives back a
// new list, and never changes the one it was given. That makes them easy to test and to undo.
//
// A note is `{ step, pitch, length, velocity }` (see `song.ts`): `step` is where it starts in the bar
// (0 to 15), `pitch` is the MIDI note number (0 to 127) and `length` is how many steps it lasts.
import { STEPS } from '#lib/beat.ts';
import type { SongNote } from '#lib/song.ts';

// The changes the clip editor and the right-click menu offer
export type ClipChange =
	'reverse' | 'flip' | 'up' | 'down' | 'octave-up' | 'octave-down' | 'earlier' | 'later';

// The notes in the order they play, the way a saved clip keeps them
function inOrder(notes: SongNote[]): SongNote[] {
	return notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
}

// Plays the bar backwards. A note that filled steps 2 and 3 now fills the steps 3 and 2 counted from
// the end, so it keeps its length: only where it starts changes.
export function reverseNotes(notes: SongNote[]): SongNote[] {
	return inOrder(notes.map((note) => ({ ...note, step: STEPS - note.step - note.length })));
}

// Turns the tune upside down: the highest note becomes the lowest and the other way round, so the
// clip stays in the same range. (For an instrument lane only: drum numbers are not a scale.)
export function flipNotes(notes: SongNote[]): SongNote[] {
	if (notes.length === 0) return [];
	const low = Math.min(...notes.map((note) => note.pitch));
	const high = Math.max(...notes.map((note) => note.pitch));
	return inOrder(notes.map((note) => ({ ...note, pitch: low + high - note.pitch })));
}

// Moves every note up (or down, with a minus) by some semitones. If a note would go off the ends of
// the keyboard (0 to 127) nothing is changed and `undefined` is given back.
export function shiftPitch(notes: SongNote[], by: number): SongNote[] | undefined {
	if (notes.some((note) => note.pitch + by < 0 || note.pitch + by > 127)) return undefined;
	return notes.map((note) => ({ ...note, pitch: note.pitch + by }));
}

// Moves every note later (or earlier, with a minus) by some steps. A note that goes past the end of
// the bar comes back in at the start, as in a loop. A long note that would then spill over the end
// of the bar is cut short so it fits.
export function shiftTime(notes: SongNote[], by: number): SongNote[] {
	return inOrder(
		notes.map((note) => {
			const step = (((note.step + by) % STEPS) + STEPS) % STEPS;
			return { ...note, step, length: Math.min(note.length, STEPS - step) };
		})
	);
}

// Does one change to a clip. `drums` is true for a drums lane, which has no tune to flip or move
// up and down. Gives back the new notes, or `undefined` when the change is not possible (so the
// caller leaves the clip alone).
export function changeNotes(
	notes: SongNote[],
	change: ClipChange,
	drums: boolean
): SongNote[] | undefined {
	if (change === 'reverse') return reverseNotes(notes);
	if (change === 'earlier') return shiftTime(notes, -1);
	if (change === 'later') return shiftTime(notes, 1);
	if (drums) return undefined;
	if (change === 'flip') return flipNotes(notes);
	if (change === 'up') return shiftPitch(notes, 1);
	if (change === 'down') return shiftPitch(notes, -1);
	return shiftPitch(notes, change === 'octave-up' ? 12 : -12);
}
