// Changing the clips of a lane: move, copy, stretch and split, as in GarageBand or Ableton. These are
// plain functions (no screen) so they can be tested. A clip that is dropped or stretched over other
// clips replaces the part of them it covers; a clip is never made to overlap another.
import { STEPS } from '#lib/beat.ts';
import { clipEnd, MAX_CLIP_BARS, type Clip, type Lane, type SongNote } from '#lib/song.ts';

// How coarse the timeline's grid is, in steps
export const SNAPS = [
	{ id: 'bar', label: 'Bar', steps: STEPS, help: 'Clips snap to whole bars.' },
	{ id: 'beat', label: 'Beat', steps: 4, help: 'Clips snap to beats (four steps).' },
	{ id: 'step', label: 'Step', steps: 1, help: 'Clips go where you put them, to the step.' }
] as const;
export type SnapId = (typeof SNAPS)[number]['id'];

// How wide a bar can be made on the timeline, in pixels, and how much each zoom step changes it
export const ZOOM_MIN = 16;
export const ZOOM_MAX = 320;
export const ZOOM_STEP = 1.3;

export const snapStep = (step: number, size: number): number => Math.round(step / size) * size;

const copyClip = (clip: Clip): Clip => ({
	...clip,
	notes: clip.notes.map((note) => ({ ...note }))
});

// A clip with its first `cut` steps taken off, so it starts `cut` steps later and its notes still
// sound at the same places in the song. Notes before the cut are lost. A looping clip keeps its
// loop going at the same place.
function trimFront(clip: Clip, cut: number): Clip {
	const content = clip.bars * STEPS;
	const rest = copyClip(clip);
	rest.start += cut;
	rest.length -= cut;
	if (clip.loop) {
		rest.notes = rest.notes
			.map((note) => ({ ...note, step: (((note.step - cut) % content) + content) % content }))
			.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
	} else {
		rest.notes = rest.notes
			.filter((note) => note.step >= cut)
			.map((note) => ({ ...note, step: note.step - cut }));
		rest.bars = Math.max(1, Math.ceil(Math.max(0, content - cut) / STEPS));
	}
	return rest;
}
// A clip cut off at `length` steps. What was past that is lost unless the clip loops.
function trimBack(clip: Clip, length: number): Clip {
	const rest = copyClip(clip);
	rest.length = length;
	if (!clip.loop) {
		rest.notes = rest.notes.filter((note) => note.step < length);
		rest.bars = Math.max(1, Math.min(rest.bars, Math.ceil(length / STEPS)));
	}
	return rest;
}

// Makes the steps from `from` up to (not including) `to` empty: clips inside go, clips that stick out
// are cut back, and a clip that has the whole range inside it is cut in two
export function clearRange(lane: Lane, from: number, to: number): void {
	const kept: Clip[] = [];
	for (const clip of lane.clips) {
		if (clipEnd(clip) <= from || clip.start >= to) {
			kept.push(clip);
			continue;
		}
		if (clip.start < from) kept.push(trimBack(clip, from - clip.start));
		if (clipEnd(clip) > to) kept.push(trimFront(clip, to - clip.start));
	}
	lane.clips = kept.sort((a, b) => a.start - b.start);
}

// Puts a clip on a lane at `start`, replacing what it covers. Returns false (and changes nothing)
// when it does not fit in the song.
export function dropClip(lane: Lane, clip: Clip, start: number, songSteps: number): boolean {
	if (start < 0 || start + clip.length > songSteps) return false;
	clearRange(lane, start, start + clip.length);
	lane.clips.push({ ...copyClip(clip), start });
	lane.clips.sort((a, b) => a.start - b.start);
	return true;
}

// Moves a clip to another start (and maybe another lane of the same kind), or copies it there. A
// move that does not fit changes nothing. `clip` must be one of `from`'s clips.
export function moveClip(
	from: Lane,
	clip: Clip,
	to: Lane,
	start: number,
	songSteps: number,
	copy: boolean
): boolean {
	if (from.kind !== to.kind || !from.clips.includes(clip)) return false;
	if (start < 0 || start + clip.length > songSteps) return false;
	const taken = copyClip(clip);
	if (start === clip.start && from === to && !copy) return true;
	if (!copy) from.clips.splice(from.clips.indexOf(clip), 1);
	return dropClip(to, taken, start, songSteps);
}

// How long a clip can be made, in steps: up to the next clip, or the end of the song
export function roomFor(lane: Lane, clip: Clip, songSteps: number): number {
	const next = lane.clips
		.filter((other) => other !== clip && other.start >= clipEnd(clip))
		.reduce((least, other) => Math.min(least, other.start), songSteps);
	return next - clip.start;
}
// Makes a clip last `length` steps (at least 1), as far as there is room
export function resizeClipTo(lane: Lane, clip: Clip, length: number, songSteps: number): boolean {
	if (!lane.clips.includes(clip)) return false;
	const wanted = Math.max(1, Math.min(length, roomFor(lane, clip, songSteps)));
	if (wanted === clip.length) return false;
	clip.length = wanted;
	return true;
}

// Cuts a clip in two at `at` (a step of the song inside it). Returns the second clip, or undefined
// when `at` is not inside the clip.
export function splitClip(lane: Lane, clip: Clip, at: number): Clip | undefined {
	if (!lane.clips.includes(clip) || at <= clip.start || at >= clipEnd(clip)) return undefined;
	const right = trimFront(clip, at - clip.start);
	const left = trimBack(clip, at - clip.start);
	lane.clips.splice(lane.clips.indexOf(clip), 1, left, right);
	return right;
}

// Gives a clip's notes one more bar (or one less). Notes in a bar that is taken away are lost.
export function setNoteBars(clip: Clip, bars: number): boolean {
	if (bars < 1 || bars > MAX_CLIP_BARS || bars === clip.bars) return false;
	clip.bars = bars;
	clip.notes = clip.notes.filter((note) => note.step < bars * STEPS);
	return true;
}

// The notes of a clip cut into bars (steps 0 to 15 in each), for the sheet music
export function clipBars(clip: Clip): SongNote[][] {
	return Array.from({ length: clip.bars }, (_, bar) =>
		clip.notes
			.filter((note) => note.step >= bar * STEPS && note.step < (bar + 1) * STEPS)
			.map((note) => ({
				...note,
				step: note.step - bar * STEPS,
				length: Math.min(note.length, (bar + 1) * STEPS - note.step)
			}))
	);
}
