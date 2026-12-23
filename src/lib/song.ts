// Song Maker's data: what a saved song holds and how a saved song is checked. Used by the server
// (to check what is saved) and the browser. It holds no secrets.
//
// A song is made of lanes. Each lane plays one thing (a drum kit or one instrument). A lane has
// clips on a timeline, as in GarageBand or Ableton: a clip starts at a step (16 steps to a bar),
// lasts any number of steps, and holds its own notes. Clips in a lane never overlap. A clip's notes
// cover `bars` bars; past them the clip is silent, or (with `loop`) the notes play again. Several
// lanes play at once. To use the same notes again, a clip is copied.
//
// The notes are stored the way a MIDI file stores them: a start (in sixteenth steps), a MIDI pitch
// (0 to 127), a length and a velocity (how hard, 1 to 127). That is on purpose, so a song can be
// turned into a .mid file, and a .mid file into a song, without losing anything. A drums lane uses
// General MIDI drum numbers as its pitches (see `DRUM_NOTES` in `midi.ts`), an instrument lane uses
// ordinary note numbers (60 is middle C).
import {
	asRecord,
	cleanEffects,
	clampNumber,
	DRUMS,
	INSTRUMENTS,
	STARTER as STARTER_BEAT,
	STEPS,
	SWING_MAX,
	TEMPO_MAX,
	TEMPO_MIN,
	type Effects
} from '#lib/beat.ts';
import { isChord, isKey, type KeyName } from '#lib/chords.ts';
import { DRUM_NOTES } from '#lib/midi.ts';
import { isKit } from '#lib/drum-kits.ts';

export const SONG_BARS_MAX = 64;
export const SONG_BARS_START = 8;
export const MAX_DRUM_LANES = 4;
// A song made before there were choices has two drums tracks
export const START_DRUM_LANES = 2;
export const MAX_INSTRUMENT_LANES = 8;
// The most notes in one clip, and in the one bar that the grid shows at a time
export const MAX_CLIP_NOTES = 512;
export const MAX_BAR_NOTES = 128;
// The longest a clip's own notes can be, in bars
export const MAX_CLIP_BARS = 16;
// The longest a clip's name can be
export const CLIP_NAME_MAX = 24;
// The most notes in a whole song, so a saved song always stays well under the project size limit
// (about 50 bytes a note)
export const MAX_SONG_NOTES = 4000;
export const MAX_SECTIONS = 16;
export const SECTION_NAME_MAX = 20;
// How many colours a section can be (they are the site's category colours, by number)
export const SECTION_COLOURS = 6;

// A named, coloured block of bars ("Verse", "Chorus"), from bar `from` to bar `to` (0 is the first
// bar). Sections never overlap.
export type Section = { name: string; colour: number; from: number; to: number };

// One note in a clip
export type SongNote = {
	// Where it starts in the clip (a bar is 16 steps), 0 up to the end of the clip's notes
	step: number;
	// A MIDI note number 0 to 127 (a General MIDI drum number in a drums lane)
	pitch: number;
	// How many steps it lasts, at least 1 and not past the end of the clip's notes (1 for a drum)
	length: number;
	// How hard it is hit, 1 to 127
	velocity: number;
};

// A clip: where it starts on the timeline and how long it lasts (both in steps), how many bars its
// notes cover, whether they repeat after that, and the notes
export type Clip = {
	start: number;
	length: number;
	// 1 to MAX_CLIP_BARS: the notes have steps from 0 to bars * 16 - 1
	bars: number;
	// Past its notes a clip is silent, unless `loop` is on: then the notes play again
	loop: boolean;
	notes: SongNote[];
	// What the clip shows on the timeline, such as "Rock beat" (the name of the loop it came from).
	// Without one, the clip shows the name of its lane.
	name?: string;
};

export type Lane = {
	kind: 'drums' | 'instrument';
	// One of INSTRUMENTS (instrument lanes only)
	instrument?: string;
	// A name the member gave the track (at most CLIP_NAME_MAX letters). Without one the track shows its
	// instrument's name ("Drums 1" and "Drums 2" for the drums).
	name?: string;
	// How loud the lane is, 0 to 100
	level: number;
	// The kit of a drums lane (see DRUM_KITS). Without one it is "All sounds".
	kit?: string;
	// How loud each drum of a drums lane is, 0 to 100. A drum that is not here is at 100.
	drumLevels?: Record<string, number>;
	// The clips, in the order they start; none of them overlap
	clips: Clip[];
};

export type SongProject = {
	tempo: number;
	swing: number;
	// How many bars long the song is, 1 to SONG_BARS_MAX
	bars: number;
	effects: Effects;
	// The key of the song (all major). It decides the key signature of the sheet music and which
	// chords are suggested; it does not change any note.
	key: KeyName;
	// Named blocks of bars, in order
	sections: Section[];
	// The chord of each bar ("" for none), one entry for each bar
	chords: string[];
	// One to MAX_DRUM_LANES drums lanes first, then one to MAX_INSTRUMENT_LANES instruments
	lanes: Lane[];
};

// The pitches a drums lane may hold: the General MIDI drum number of each of our drums
const DRUM_PITCHES = new Set(Object.values(DRUM_NOTES));

export const defaultVelocity = 100;

// The drum that has this General MIDI drum number, or undefined
const DRUM_BY_PITCH = new Map(Object.entries(DRUM_NOTES).map(([id, pitch]) => [pitch, id]));
export const drumForPitch = (pitch: number): string | undefined => DRUM_BY_PITCH.get(pitch);

// "C4" for note 60, "A#2" for note 46 (the names the sound player understands)
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (pitch: number): string =>
	`${NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`;

export const clipEnd = (clip: Clip): number => clip.start + clip.length;
// The clip that is playing at this step of the song (a step counted from the start), if any
export function clipAtStep(lane: Lane, step: number): Clip | undefined {
	return lane.clips.find((clip) => step >= clip.start && step < clipEnd(clip));
}
// Where in its notes a clip is at this step of the song, or undefined where it is silent (past its
// notes and not looping)
export function localStep(clip: Clip, step: number): number | undefined {
	const content = clip.bars * STEPS;
	const local = step - clip.start;
	if (local < content) return local;
	return clip.loop ? local % content : undefined;
}
// The notes that start at this step of the song
export function notesAtStep(lane: Lane, step: number): SongNote[] {
	const clip = clipAtStep(lane, step);
	const local = clip ? localStep(clip, step) : undefined;
	return clip && local !== undefined ? clip.notes.filter((note) => note.step === local) : [];
}

// The notes of one bar as the grid shows them, with steps counted from the start of the bar (0 to
// 15): the notes of every clip that is playing in that bar, loops included. A note is cut at the end
// of the bar.
export function barNotes(lane: Lane, bar: number): SongNote[] {
	const found: SongNote[] = [];
	for (let at = bar * STEPS; at < (bar + 1) * STEPS; at += 1)
		for (const note of notesAtStep(lane, at))
			found.push({
				step: at - bar * STEPS,
				pitch: note.pitch,
				length: Math.max(1, Math.min(note.length, (bar + 1) * STEPS - at)),
				velocity: note.velocity
			});
	return found;
}
// Every note of a lane as it sounds, with steps counted from the start of the song and each note's
// whole length (the sheet music cuts them into bars and ties them across the bar lines)
export function laneNotes(lane: Lane, bars: number): SongNote[] {
	const found: SongNote[] = [];
	for (let at = 0; at < bars * STEPS; at += 1)
		for (const note of notesAtStep(lane, at)) found.push({ ...note, step: at });
	return found;
}
export const barHasNotes = (lane: Lane, bar: number): boolean => barNotes(lane, bar).length > 0;

// Puts new notes in a bar, in place of the notes the bar had (`notes` have steps 0 to 15). The clip
// that is playing there is changed, so a bar of a longer clip changes that clip. With no clip there,
// a clip of one bar is made. Past the notes of a clip that does not loop, its notes are made longer
// to reach the bar. Returns false when that would pass MAX_CLIP_BARS.
export function setBarNotes(lane: Lane, bar: number, notes: SongNote[]): boolean {
	const from = bar * STEPS;
	const clip = clipAtStep(lane, from);
	if (!clip) {
		if (notes.length === 0) return true;
		const next = lane.clips.find((other) => other.start > from);
		const length = Math.min(STEPS, (next?.start ?? Infinity) - from);
		lane.clips.push({
			start: from,
			length,
			bars: 1,
			loop: false,
			notes: notes.filter((note) => note.step < length).map((note) => ({ ...note }))
		});
		lane.clips.sort((a, b) => a.start - b.start);
		return true;
	}
	const content = clip.bars * STEPS;
	let offset = from - clip.start;
	if (offset >= content) {
		if (clip.loop) offset %= content;
		else {
			const wanted = Math.ceil((offset + STEPS) / STEPS);
			if (wanted > MAX_CLIP_BARS) return false;
			if (notes.length === 0) return true;
			clip.bars = wanted;
		}
	}
	clip.notes = [
		...clip.notes.filter((note) => note.step < offset || note.step >= offset + STEPS),
		...notes.map((note) => ({ ...note, step: note.step + offset }))
	]
		.filter((note) => note.step < clip.bars * STEPS)
		.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
	// A clip of one bar that was made for the grid and is empty again is not kept
	if (clip.notes.length === 0 && clip.bars === 1 && clip.length <= STEPS)
		lane.clips.splice(lane.clips.indexOf(clip), 1);
	return true;
}

// Makes room for a new bar at `at`: clips after it move one bar later, and a clip that has the bar
// inside it is made one bar longer
export function insertBarInLane(lane: Lane, at: number): void {
	const point = at * STEPS;
	for (const clip of lane.clips) {
		if (clip.start >= point) clip.start += STEPS;
		else if (clipEnd(clip) > point) clip.length += STEPS;
	}
}
// Takes bar `at` out: clips after it move one bar earlier, a clip that has the bar inside it is made
// one bar shorter, and a clip that was only that bar goes
export function deleteBarInLane(lane: Lane, at: number): void {
	const point = at * STEPS;
	const kept: Clip[] = [];
	for (const clip of lane.clips) {
		if (clip.start >= point + STEPS) {
			clip.start -= STEPS;
		} else if (clip.start >= point) {
			// Starts inside the bar: it now starts where the bar was, and loses what was in the bar
			clip.length -= Math.min(clip.length, point + STEPS - clip.start);
			clip.start = point;
			if (clip.length < 1) continue;
		} else if (clipEnd(clip) > point) {
			clip.length -= Math.min(STEPS, clipEnd(clip) - point);
		}
		kept.push(clip);
	}
	lane.clips = kept;
}
// Cuts the clips back to a song of `bars` bars
export function fitLaneToBars(lane: Lane, bars: number): void {
	const end = bars * STEPS;
	lane.clips = lane.clips
		.filter((clip) => clip.start < end)
		.map((clip) => (clipEnd(clip) > end ? { ...clip, length: end - clip.start } : clip));
}

export function blankLane(kind: Lane['kind'], instrument?: string, kit?: string): Lane {
	return {
		kind,
		...(kind === 'instrument' ? { instrument: instrument ?? 'xylophone' } : {}),
		...(kind === 'drums' && kit && kit !== 'all' ? { kit } : {}),
		level: 100,
		clips: []
	};
}

// A new song: two empty drums lanes and one empty instrument lane
export function blankSong(): SongProject {
	const bars = SONG_BARS_START;
	return {
		tempo: STARTER_BEAT.tempo,
		swing: 0,
		bars,
		effects: { ...STARTER_BEAT.effects },
		key: 'C',
		sections: [],
		chords: Array.from({ length: bars }, () => ''),
		lanes: [
			blankLane('drums', undefined, 'drums'),
			blankLane('drums', undefined, 'world'),
			blankLane('instrument', 'xylophone')
		]
	};
}

// The number if it is a whole number from min to max, otherwise undefined
function inRange(value: unknown, min: number, max: number): number | undefined {
	return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
		? value
		: undefined;
}

function cleanNote(value: unknown, drums: boolean, steps: number): SongNote | undefined {
	const sent = asRecord(value);
	// A note outside the clip or the MIDI range is dropped, not squeezed in
	const step = inRange(sent.step, 0, steps - 1);
	const pitch = inRange(sent.pitch, 0, 127);
	if (step === undefined || pitch === undefined) return undefined;
	// A drum we do not have is dropped
	if (drums && !DRUM_PITCHES.has(pitch)) return undefined;
	return {
		step,
		pitch,
		// A note cannot run past the end of the clip's notes, and a drum is a single hit
		length: drums ? 1 : clampNumber(sent.length, 1, steps - step, 1),
		velocity: clampNumber(sent.velocity, 1, 127, defaultVelocity)
	};
}

// A clip's name from whatever was sent: plain text, no longer than CLIP_NAME_MAX, or '' for none
export function cleanClipName(value: unknown): string {
	if (typeof value !== 'string') return '';
	return Array.from(value)
		.filter((letter) => letter >= ' ' && letter !== '\u007f')
		.join('')
		.trim()
		.slice(0, CLIP_NAME_MAX);
}

// A clip from whatever was sent, or undefined when it has no place in a song of `songSteps` steps
export function cleanClip(value: unknown, drums: boolean, songSteps: number): Clip | undefined {
	const sent = asRecord(value);
	const start = inRange(sent.start, 0, songSteps - 1);
	if (start === undefined) return undefined;
	const bars = clampNumber(sent.bars, 1, MAX_CLIP_BARS, 1);
	const length = clampNumber(sent.length, 1, songSteps - start, Math.min(STEPS, songSteps - start));
	const seen = new Set<string>();
	const notes: SongNote[] = [];
	for (const item of Array.isArray(sent.notes) ? (sent.notes as unknown[]) : []) {
		const note = cleanNote(item, drums, bars * STEPS);
		if (!note) continue;
		// Two notes of the same pitch at the same step would be one: keep the first
		const key = `${note.step}:${note.pitch}`;
		if (seen.has(key)) continue;
		seen.add(key);
		notes.push(note);
		if (notes.length >= MAX_CLIP_NOTES) break;
	}
	// In the order they play, which also keeps a saved song the same whatever order it was sent in
	notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
	const name = cleanClipName(sent.name);
	return { start, length, bars, loop: sent.loop === true, notes, ...(name ? { name } : {}) };
}

function cleanLane(value: unknown, kind: Lane['kind'], bars: number): Lane {
	const sent = asRecord(value);
	const drums = kind === 'drums';
	const instrument = INSTRUMENTS.some((item) => item.id === sent.instrument)
		? (sent.instrument as string)
		: 'xylophone';
	const found: Clip[] = [];
	for (const item of Array.isArray(sent.clips) ? (sent.clips as unknown[]) : []) {
		const clip = cleanClip(item, drums, bars * STEPS);
		if (clip) found.push(clip);
	}
	// In the order they start. A clip that runs into the next one is cut where the next starts, and a
	// clip that starts where another does is left out.
	found.sort((a, b) => a.start - b.start);
	const clips: Clip[] = [];
	for (const clip of found) {
		const before = clips[clips.length - 1];
		if (before && clipEnd(before) > clip.start) {
			if (clip.start === before.start) continue;
			before.length = clip.start - before.start;
		}
		clips.push(clip);
	}
	// How loud each drum is, for the drums that we have (100 is left out, it is the usual)
	const drumLevels: Record<string, number> = {};
	if (drums) {
		const sentLevels = asRecord(sent.drumLevels);
		for (const drum of DRUMS) {
			const level = clampNumber(sentLevels[drum.id], 0, 100, 100);
			if (level !== 100) drumLevels[drum.id] = level;
		}
	}
	return {
		kind,
		...(drums ? {} : { instrument }),
		...(drums && isKit(sent.kit) && sent.kit !== 'all' ? { kit: sent.kit } : {}),
		...(Object.keys(drumLevels).length > 0 ? { drumLevels } : {}),
		...(cleanClipName(sent.name) ? { name: cleanClipName(sent.name) } : {}),
		level: clampNumber(sent.level, 0, 100, 100),
		clips
	};
}

// Makes whatever was sent into a safe song: the numbers are kept in range, unknown drums and
// instruments are dropped, and the lanes are always one to four drums lanes followed by one to eight
// instrument lanes, whatever the order they were sent in.
export function cleanSongProject(value: unknown): SongProject {
	const record = asRecord(value);
	const bars = clampNumber(record.bars, 1, SONG_BARS_MAX, SONG_BARS_START);
	const sent = (Array.isArray(record.lanes) ? (record.lanes as unknown[]) : []).map(asRecord);
	const sentDrums = sent.filter((lane) => lane.kind === 'drums');
	const sentInstruments = sent.filter((lane) => lane.kind === 'instrument');

	const lanes: Lane[] = [];
	const drumCount =
		sentDrums.length === 0 ? START_DRUM_LANES : Math.min(sentDrums.length, MAX_DRUM_LANES);
	for (let index = 0; index < drumCount; index += 1)
		lanes.push(cleanLane(sentDrums[index], 'drums', bars));
	const instruments = sentInstruments.slice(0, MAX_INSTRUMENT_LANES);
	if (instruments.length === 0) instruments.push({});
	for (const lane of instruments) lanes.push(cleanLane(lane, 'instrument', bars));

	// A song can only have MAX_SONG_NOTES notes: the notes after that (the last bars of the last
	// lanes) are left out
	let room = MAX_SONG_NOTES;
	for (const lane of lanes)
		for (const clip of lane.clips) {
			clip.notes = clip.notes.slice(0, room);
			room -= clip.notes.length;
		}

	return {
		tempo: clampNumber(record.tempo, TEMPO_MIN, TEMPO_MAX, STARTER_BEAT.tempo),
		swing: clampNumber(record.swing, 0, SWING_MAX, 0),
		bars,
		effects: cleanEffects(record.effects),
		key: isKey(record.key) ? record.key : 'C',
		sections: cleanSections(record.sections, bars),
		chords: Array.from({ length: bars }, (_, bar) => {
			const sentChord = Array.isArray(record.chords) ? (record.chords as unknown[])[bar] : '';
			return typeof sentChord === 'string' && isChord(sentChord) ? sentChord.trim() : '';
		}),
		lanes
	};
}

// The sections that are good: a name, a colour, bars inside the song, and none overlapping an
// earlier one. They come back in the order of their first bar.
export function cleanSections(value: unknown, bars: number): Section[] {
	const found: Section[] = [];
	for (const item of Array.isArray(value) ? (value as unknown[]) : []) {
		const sent = asRecord(item);
		const from = inRange(sent.from, 0, bars - 1);
		const to = inRange(sent.to, 0, bars - 1);
		if (from === undefined || to === undefined || to < from) continue;
		const name = typeof sent.name === 'string' ? sent.name.trim().slice(0, SECTION_NAME_MAX) : '';
		found.push({
			name: name === '' ? 'Section' : name,
			colour: clampNumber(sent.colour, 0, SECTION_COLOURS - 1, 0),
			from,
			to
		});
	}
	found.sort((a, b) => a.from - b.from);
	const kept: Section[] = [];
	for (const section of found) {
		if (kept.length >= MAX_SECTIONS) break;
		if (kept.length > 0 && section.from <= kept[kept.length - 1].to) continue;
		kept.push(section);
	}
	return kept;
}

// A new song starts with a drum beat and a little tune, so there is something to hear at once. The
// clips are made fresh each time, because every clip is its own.
const STARTER_DRUMS: [number, number][] = [
	[0, 36],
	[0, 42],
	[2, 42],
	[4, 38],
	[4, 42],
	[6, 42],
	[8, 36],
	[8, 42],
	[10, 36],
	[10, 42],
	[12, 38],
	[12, 42],
	[14, 42]
];
const TUNE_A: [number, number, number][] = [
	[0, 64, 2],
	[4, 67, 2],
	[8, 69, 2],
	[12, 67, 2]
];
const TUNE_B: [number, number, number][] = [
	[0, 72, 2],
	[4, 69, 2],
	[8, 67, 2],
	[12, 64, 4]
];
const barClip = (bar: number, notes: SongNote[]): Clip => ({
	start: bar * STEPS,
	length: STEPS,
	bars: 1,
	loop: false,
	notes
});
const drumBar = (bar: number): Clip =>
	barClip(
		bar,
		STARTER_DRUMS.map(([step, pitch]) => ({ step, pitch, length: 1, velocity: 100 }))
	);
const tuneBar = (bar: number, second: boolean): Clip =>
	barClip(
		bar,
		(second ? TUNE_B : TUNE_A).map(([step, pitch, length]) => ({
			step,
			pitch,
			length,
			velocity: 100
		}))
	);
export function starterSong(): SongProject {
	const eight = Array.from({ length: SONG_BARS_START }, (_, bar) => bar);
	return {
		tempo: 100,
		swing: 0,
		bars: SONG_BARS_START,
		effects: { ...STARTER_BEAT.effects },
		key: 'C',
		sections: [
			{ name: 'Verse', colour: 0, from: 0, to: 3 },
			{ name: 'Chorus', colour: 2, from: 4, to: 7 }
		],
		chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'],
		lanes: [
			{ kind: 'drums', kit: 'drums', level: 100, clips: eight.map(drumBar) },
			blankLane('drums', undefined, 'world'),
			{
				kind: 'instrument',
				instrument: 'xylophone',
				level: 100,
				clips: eight.map((bar) => tuneBar(bar, bar % 2 === 1))
			}
		]
	};
}

export const STARTER: SongProject = starterSong();

// How many notes a song has (for the thumbnail, the limit and the challenges)
export function countSongNotes(song: SongProject): number {
	return song.lanes.reduce(
		(total, lane) => total + lane.clips.reduce((sum, clip) => sum + clip.notes.length, 0),
		0
	);
}
