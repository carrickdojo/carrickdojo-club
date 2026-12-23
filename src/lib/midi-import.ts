// Importing a .mid file into a Song Maker song. The file is read in the browser with the
// @tonejs/midi package (loaded only when a file is chosen) and nothing is uploaded. There are two
// steps. `scanMidi` looks inside the file and says what is in it (the tracks, the speed, how long it
// is) with sensible choices already made. The member can change those choices, and `midiToSong` then
// builds the song from the file and the choices. A .mid file can hold more than a song may (more
// tracks, longer, drums we do not have), so everything is fitted into the limits and `messages`
// says what was changed or left out, in words a ninja can read. A file that cannot be used at all
// gives `error` instead.
import { isKey } from '#lib/chords.ts';
import { DRUM_FALLBACKS, DRUM_NOTES, instrumentForProgram } from '#lib/midi.ts';
import { TEMPO_MAX, TEMPO_MIN, STEPS } from '#lib/beat.ts';
import {
	blankLane,
	cleanClipName,
	cleanSongProject,
	countSongNotes,
	MAX_CLIP_NOTES,
	MAX_SONG_NOTES,
	MAX_INSTRUMENT_LANES,
	SONG_BARS_MAX,
	type Clip,
	type Lane,
	type SongNote
} from '#lib/song.ts';

export const IMPORT_MAX_BYTES = 100 * 1024;

// Notes are put into clips this many bars long, so a note that crosses a bar line keeps its length
const CLIP_BARS = 4;
const CLIP_STEPS = CLIP_BARS * STEPS;

// How many notes the song has at the end: `before` is what was found in the file (after the choices),
// `after` is what is left once repeated bars are kept only once
export type ImportCounts = { before: number; after: number };

export type ImportResult =
	| { song: ReturnType<typeof cleanSongProject>; messages: string[]; counts: ImportCounts }
	| { error: string };

// One track of the file that has notes in it
export type ScanTrack = {
	// The track's number in the file
	id: number;
	name: string;
	// A drums track (channel 10) or a tune track
	drums: boolean;
	notes: number;
	// The first and last bar with a note in it (counting from 0)
	firstBar: number;
	lastBar: number;
	// How many notes start in each bar (counting from bar 0), so the panel can count what a choice of
	// bars would bring in
	barNotes: number[];
	// The sound we would use for it (tune tracks only)
	instrument: string;
};

export type Scan = {
	tracks: ScanTrack[];
	// The speed of the file, kept between TEMPO_MIN and TEMPO_MAX
	tempo: number;
	// How many bars the file has (up to its last note)
	bars: number;
	// Things to tell the member before they choose
	notes: string[];
};

// What the member chose. Bars count from 0.
export type ImportOptions = {
	// Which tracks to bring in, by track number
	use: Record<number, boolean>;
	// The sound for each tune track
	instruments: Record<number, string>;
	// Notes move to the nearest 1 (sixteenth), 2 (eighth) or 4 (quarter) steps
	snap: 1 | 2 | 4;
	fromBar: number;
	toBar: number;
	tempo: number;
	// Leave out the very quietest notes of every track
	quiet: boolean;
	// For these tune tracks keep only the top note of each chord
	topOnly: Record<number, boolean>;
};

// The drums that go on the first drums lane (the rest go on the second): kick, snare, hi-hats, clap
const MAIN_DRUMS = new Set([36, 38, 42, 46, 39]);

type MidiFile = InstanceType<typeof import('@tonejs/midi').Midi>;

async function load(bytes: Uint8Array): Promise<MidiFile | string> {
	if (bytes.length > IMPORT_MAX_BYTES)
		return `That file is too big. The most is ${IMPORT_MAX_BYTES / 1024} KB.`;
	const { Midi } = await import('@tonejs/midi');
	let midi: MidiFile;
	try {
		midi = new Midi(bytes);
	} catch {
		return 'That does not look like a MIDI file (.mid).';
	}
	if (!(midi.header.ppq / 4 > 0)) return 'That MIDI file has no usable timing.';
	return midi;
}

const fitTempo = (midi: MidiFile): number =>
	Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(midi.header.tempos[0]?.bpm ?? 120)));

const isDrums = (track: MidiFile['tracks'][number]): boolean =>
	track.channel === 9 || track.instrument.percussion;

const barOf = (ticks: number, midi: MidiFile): number =>
	Math.floor(Math.round(ticks / (midi.header.ppq / 4)) / STEPS);

// Looks inside a file and chooses what to bring in: every drums track, and the first
// MAX_INSTRUMENT_LANES tune tracks
export async function scanMidi(
	bytes: Uint8Array
): Promise<{ scan: Scan; options: ImportOptions } | { error: string }> {
	const midi = await load(bytes);
	if (typeof midi === 'string') return { error: midi };
	const tracks: ScanTrack[] = [];
	midi.tracks.forEach((track, id) => {
		if (track.notes.length === 0) return;
		const bars = track.notes.map((note) => barOf(note.ticks, midi));
		const barNotes: number[] = Array.from({ length: Math.max(...bars) + 1 }, () => 0);
		for (const bar of bars) barNotes[Math.max(0, bar)] += 1;
		tracks.push({
			id,
			name: cleanClipName(track.name || track.instrument.name),
			drums: isDrums(track),
			notes: track.notes.length,
			firstBar: Math.min(...bars),
			lastBar: Math.max(...bars),
			barNotes,
			instrument: instrumentForProgram(track.instrument.number)
		});
	});
	if (tracks.length === 0) return { error: 'There are no notes in that MIDI file.' };
	const notes: string[] = [];
	const signature = midi.header.timeSignatures[0]?.timeSignature;
	if (signature && (signature[0] !== 4 || signature[1] !== 4))
		notes.push(
			`This song is in ${signature[0]}/${signature[1]}, not 4/4, so its bars may not line up with ours.`
		);
	if (midi.header.tempos.length > 1)
		notes.push('The speed changes during this song. Only the first speed is used.');
	const bars = Math.max(...tracks.map((track) => track.lastBar)) + 1;
	const tempo = fitTempo(midi);
	const use: Record<number, boolean> = {};
	const instruments: Record<number, string> = {};
	let tunes = 0;
	for (const track of tracks) {
		if (track.drums) use[track.id] = true;
		else {
			tunes += 1;
			use[track.id] = tunes <= MAX_INSTRUMENT_LANES;
			instruments[track.id] = track.instrument;
		}
	}
	if (tunes > MAX_INSTRUMENT_LANES)
		notes.push(
			`This file has ${tunes} tune tracks and a song has room for ${MAX_INSTRUMENT_LANES}. The first ${MAX_INSTRUMENT_LANES} are ticked. To use a different one, untick one first.`
		);
	if (bars > SONG_BARS_MAX)
		notes.push(
			`The file is ${bars} bars long and a song can have ${SONG_BARS_MAX}. Choose which bars to bring in.`
		);
	return {
		scan: { tracks, tempo, bars, notes },
		options: {
			use,
			instruments,
			snap: 1,
			fromBar: 0,
			toBar: Math.min(bars, SONG_BARS_MAX) - 1,
			tempo,
			quiet: false,
			topOnly: {}
		}
	};
}

type Found = { at: number; note: SongNote };

// Notes quieter than this part of the loudest note of their track are "very quiet"
const QUIET_PART = 0.35;

// Takes away what nobody would miss: the same note written twice at the same moment (kept once, with
// the longest length and the loudest hit), and, if asked, every note but the highest of each chord.
// Returns what is left and how many notes went.
function tidy(
	found: Found[],
	topOnly: boolean
): { found: Found[]; doubled: number; lower: number } {
	const once = new Map<string, Found>();
	for (const item of found) {
		const key = `${item.at}:${item.note.pitch}`;
		const have = once.get(key);
		if (!have) once.set(key, { at: item.at, note: { ...item.note } });
		else {
			have.note.length = Math.max(have.note.length, item.note.length);
			have.note.velocity = Math.max(have.note.velocity, item.note.velocity);
		}
	}
	let kept = [...once.values()];
	const doubled = found.length - kept.length;
	let lower = 0;
	if (topOnly) {
		const top = new Map<number, Found>();
		for (const item of kept) {
			const have = top.get(item.at);
			if (!have || item.note.pitch > have.note.pitch) top.set(item.at, item);
		}
		lower = kept.length - top.size;
		kept = [...top.values()];
	}
	return { found: kept, doubled, lower };
}

const sameNote = (a: SongNote, b: SongNote): boolean =>
	a.step === b.step && a.pitch === b.pitch && a.length === b.length && a.velocity === b.velocity;
const sameNotes = (a: SongNote[], b: SongNote[]): boolean =>
	a.length === b.length && a.every((note, index) => sameNote(note, b[index]));

// A clip whose notes are the same every bar (or every 2 bars) keeps one bar (or 2) and plays them
// again, so it sounds the same and holds fewer notes. A note that would run over the end of the
// shorter stretch stops it from being shortened.
function shrink(clip: Clip): Clip {
	for (const bars of [1, 2]) {
		const size = bars * STEPS;
		if (clip.length <= size || clip.length % size !== 0) continue;
		if (clip.notes.some((note) => (note.step % size) + note.length > size)) continue;
		const first = clip.notes.filter((note) => note.step < size);
		const repeats = clip.length / size;
		if (clip.notes.length !== first.length * repeats) continue;
		const known = new Set(
			first.map((note) => `${note.step}:${note.pitch}:${note.length}:${note.velocity}`)
		);
		const same = clip.notes.every((note) =>
			known.has(`${note.step % size}:${note.pitch}:${note.length}:${note.velocity}`)
		);
		if (same) return { ...clip, bars, loop: true, notes: first };
	}
	return clip;
}

// Clips that follow each other with the same notes become one clip that plays them again
function mergeRepeats(clips: Clip[]): Clip[] {
	const merged: Clip[] = [];
	for (const clip of clips) {
		const last = merged[merged.length - 1];
		if (
			last &&
			last.start + last.length === clip.start &&
			last.bars === clip.bars &&
			last.length % (last.bars * STEPS) === 0 &&
			sameNotes(last.notes, clip.notes)
		)
			merged[merged.length - 1] = { ...last, length: last.length + clip.length, loop: true };
		else merged.push(clip);
	}
	return merged;
}

// Builds a song from a file and the member's choices (without choices, the ones `scanMidi` makes)
export async function midiToSong(bytes: Uint8Array, chosen?: ImportOptions): Promise<ImportResult> {
	const midi = await load(bytes);
	if (typeof midi === 'string') return { error: midi };
	let options = chosen;
	if (!options) {
		const scanned = await scanMidi(bytes);
		if ('error' in scanned) return scanned;
		options = scanned.options;
	}
	const { snap } = options;
	const fromBar = Math.max(0, Math.floor(options.fromBar));
	const toBar = Math.min(Math.floor(options.toBar), fromBar + SONG_BARS_MAX - 1);
	if (!(toBar >= fromBar)) return { error: 'Choose at least one bar to bring in.' };
	const messages: string[] = [];
	const signature = midi.header.timeSignatures[0]?.timeSignature;
	if (signature && (signature[0] !== 4 || signature[1] !== 4))
		messages.push('This song is not in 4/4, so its bars may not line up with ours.');
	if (midi.header.tempos.length > 1)
		messages.push('The speed changes during this song. Only the first speed is used.');

	const ticksPerStep = midi.header.ppq / 4;
	let quietCount = 0;
	let doubledCount = 0;
	const topNames: string[] = [];
	// Cuts one track into notes with a place in the chosen bars (in steps from the first one)
	const cut = (
		all: { ticks: number; durationTicks: number; velocity: number; midi: number }[]
	): Found[] => {
		const found: Found[] = [];
		// The very quietest notes of the track go first, if the member asked
		const loudest = Math.max(0, ...all.map((note) => note.velocity));
		const notes = options.quiet ? all.filter((note) => note.velocity >= loudest * QUIET_PART) : all;
		quietCount += all.length - notes.length;
		for (const note of notes) {
			const position = Math.round(note.ticks / ticksPerStep / snap) * snap;
			const bar = Math.floor(position / STEPS);
			if (bar < fromBar || bar > toBar) continue;
			let at = position - fromBar * STEPS;
			let left = Math.max(snap, Math.round(note.durationTicks / ticksPerStep / snap) * snap);
			// A note that goes past the end of a clip goes on at the start of the next clip, so it is
			// not shortened (a clip is only how we hold the notes: nobody needs to know about it)
			while (left > 0 && at < (toBar - fromBar + 1) * STEPS + CLIP_STEPS) {
				const length = Math.min(left, CLIP_STEPS - (at % CLIP_STEPS));
				found.push({
					at,
					note: {
						step: at % CLIP_STEPS,
						pitch: note.midi,
						length,
						velocity: Math.min(127, Math.max(1, Math.round(note.velocity * 127)))
					}
				});
				at += length;
				left -= length;
			}
		}
		return found;
	};

	// Sorts what was found into drums (by lane) and tunes (by track)
	const drumFound: [Found[], Found[]] = [[], []];
	const tunes: { name: string; instrument: string; found: Found[] }[] = [];
	let unknownDrums = 0;
	const leftOutNames: string[] = [];
	midi.tracks.forEach((track, id) => {
		if (track.notes.length === 0 || !options.use[id]) return;
		if (isDrums(track)) {
			const mapped = track.notes.flatMap((note) => {
				const pitch = DRUM_FALLBACKS[note.midi] ?? note.midi;
				if (!Object.values(DRUM_NOTES).includes(pitch)) {
					unknownDrums += 1;
					return [];
				}
				return [{ ...note, midi: pitch }];
			});
			for (const item of cut(mapped)) drumFound[MAIN_DRUMS.has(item.note.pitch) ? 0 : 1].push(item);
			return;
		}
		if (tunes.length >= MAX_INSTRUMENT_LANES) {
			leftOutNames.push(cleanClipName(track.name || track.instrument.name) || `Track ${id + 1}`);
			return;
		}
		const tidied = tidy(cut(track.notes), options.topOnly[id] === true);
		doubledCount += tidied.doubled;
		const name = cleanClipName(track.name || track.instrument.name);
		if (tidied.lower > 0) topNames.push(`${name || `Track ${id + 1}`} (${tidied.lower})`);
		tunes.push({
			name,
			instrument: options.instruments[id] ?? instrumentForProgram(track.instrument.number),
			found: tidied.found
		});
	});
	if (leftOutNames.length > 0)
		messages.push(
			`Left out, because a song has room for ${MAX_INSTRUMENT_LANES} tune tracks: ${leftOutNames.join(', ')}.`
		);
	if (unknownDrums > 0)
		messages.push(
			`${unknownDrums} drum ${unknownDrums === 1 ? 'hit was' : 'hits were'} left out because we do not have that drum.`
		);

	for (const lane of [0, 1] as const) {
		const tidied = tidy(drumFound[lane], false);
		doubledCount += tidied.doubled;
		drumFound[lane] = tidied.found;
	}
	if (quietCount > 0)
		messages.push(
			`${quietCount} very quiet ${quietCount === 1 ? 'note was' : 'notes were'} left out, as you asked.`
		);
	if (topNames.length > 0)
		messages.push(
			`Only the top note of each chord was kept, so these lost notes: ${topNames.join(', ')}.`
		);
	if (doubledCount > 0)
		messages.push(
			`${doubledCount} ${doubledCount === 1 ? 'note was' : 'notes were'} written twice at the same moment in the file, so each is kept once.`
		);

	// The song is as long as its last note
	const all = [...drumFound[0], ...drumFound[1], ...tunes.flatMap((track) => track.found)];
	if (all.length === 0) return { error: 'There are no notes in the tracks and bars you chose.' };
	const bars = Math.max(...all.map((item) => Math.floor(item.at / STEPS))) + 1;

	// Puts the notes of one track into clips of CLIP_BARS bars, named after the track
	let droppedNotes = 0;
	let beforeNotes = 0;
	function toLane(lane: Lane, found: Found[], name: string): Lane {
		const byClip = new Map<number, SongNote[]>();
		for (const item of found) {
			const index = Math.floor(item.at / CLIP_STEPS);
			byClip.set(index, [...(byClip.get(index) ?? []), item.note]);
		}
		for (const [index, notes] of byClip) {
			if (notes.length > MAX_CLIP_NOTES) droppedNotes += notes.length - MAX_CLIP_NOTES;
			const start = index * CLIP_STEPS;
			notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
			lane.clips.push({
				start,
				length: Math.min(CLIP_STEPS, bars * STEPS - start),
				bars: CLIP_BARS,
				loop: false,
				notes: notes.slice(0, MAX_CLIP_NOTES),
				...(name ? { name } : {})
			});
		}
		lane.clips.sort((a, b) => a.start - b.start);
		beforeNotes += lane.clips.reduce((sum, clip) => sum + clip.notes.length, 0);
		lane.clips = mergeRepeats(lane.clips.map(shrink));
		if (name) lane.name = name;
		return lane;
	}

	const lanes: Lane[] = [
		toLane(blankLane('drums'), drumFound[0], ''),
		toLane(blankLane('drums'), drumFound[1], '')
	];
	for (const track of tunes.filter((item) => item.found.length > 0))
		lanes.push(toLane(blankLane('instrument', track.instrument), track.found, track.name));
	if (droppedNotes > 0)
		messages.push(
			`${droppedNotes} ${droppedNotes === 1 ? 'note was' : 'notes were'} left out: a very busy stretch of 4 bars can only hold ${MAX_CLIP_NOTES} notes in one track.`
		);

	const tempo = Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(options.tempo)));
	// The key is kept when the file says one of the major keys we know. Other keys stay as C, and no
	// note is changed either way.
	const sentKey = midi.header.keySignatures[0];
	const key = sentKey && sentKey.scale === 'major' && isKey(sentKey.key) ? sentKey.key : 'C';
	if (sentKey && key === 'C' && sentKey.key !== 'C')
		messages.push(`The key (${sentKey.key} ${sentKey.scale}) is not one we have, so C is used.`);
	const song = cleanSongProject({ tempo, bars, key, lanes });
	const kept = countSongNotes(song);
	const given = lanes.reduce(
		(total, lane) => total + lane.clips.reduce((sum, clip) => sum + clip.notes.length, 0),
		0
	);
	if (given < beforeNotes)
		messages.push(
			`Bars that repeat are kept once and played again, so ${beforeNotes} notes became ${given} and it sounds the same.`
		);
	if (kept < given) {
		// Which tracks lost notes: the notes at the end of the last tracks go first
		const lost = song.lanes
			.map((lane, index) => {
				const was = lanes[index].clips.reduce((sum, clip) => sum + clip.notes.length, 0);
				const now = lane.clips.reduce((sum, clip) => sum + clip.notes.length, 0);
				return was > now
					? `${lane.name ?? (lane.kind === 'drums' ? `Drums ${index + 1}` : 'a tune track')} (${was - now})`
					: '';
			})
			.filter(Boolean);
		messages.push(
			`A song can have ${MAX_SONG_NOTES} notes and this one needed ${given}. The ${given - kept} notes at the end of ${lost.join(', ')} were left out. To keep them, untick a track or choose fewer bars.`
		);
	}
	return { song, messages, counts: { before: beforeNotes, after: given } };
}

// What a set of choices would bring in, counted from the scan (no file needed), so the panel can say
// before anything is built whether it fits: the notes in the ticked tracks and bars, the tune
// tracks ticked, and how far over the limits that is
export type ImportEstimate = {
	notes: number;
	tunes: number;
	overNotes: number;
	overTunes: number;
};
export function estimateImport(scan: Scan, options: ImportOptions): ImportEstimate {
	let notes = 0;
	let tunes = 0;
	for (const track of scan.tracks) {
		if (!options.use[track.id]) continue;
		if (!track.drums) tunes += 1;
		for (let bar = options.fromBar; bar <= options.toBar; bar += 1)
			notes += track.barNotes[bar] ?? 0;
	}
	return {
		notes,
		tunes,
		overNotes: Math.max(0, notes - MAX_SONG_NOTES),
		overTunes: Math.max(0, tunes - MAX_INSTRUMENT_LANES)
	};
}
