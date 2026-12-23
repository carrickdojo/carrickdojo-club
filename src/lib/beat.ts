// The beat maker's data: what a saved beat holds, the drums and instruments to pick from, and how a
// saved beat is checked. Used by the server (to check what is saved) and the browser (the beat
// maker). It holds no secrets and imports nothing but the instrument list.
//
// A beat is a grid of 16 steps. Each row is one drum, or one note of an instrument. A row is saved
// as text of 16 characters: "1" for a hit and "0" for a rest, so a whole beat is small. A beat has
// one to four patterns (A to D, each its own grid), and a song says in which order they play.
import instruments from '../content/instruments.json';
import { SOUND_HOST } from '#lib/sound-library.ts';

export const STEPS = 16;
export const TEMPO_MIN = 60;
export const TEMPO_MAX = 180;
export const SWING_MAX = 50;

// The drums, in the order the grid shows them. Each has a file in the sounds bucket.
export const DRUMS: { id: string; label: string; help: string }[] = instruments.drums;

// The instruments that play notes. `octave` is where the 8 rows of notes start, and `notes` says
// which sample file holds each note we have recorded (the player stretches them to reach the rest).
export const INSTRUMENTS: {
	id: string;
	label: string;
	// One friendly sentence about it, shown as a tip
	help: string;
	octave: number;
	notes: Record<string, string>;
	// The folder of its sample files in the sounds bucket (its id, unless two sounds share files)
	folder: string;
	// Played through distortion (the rock guitar)
	crunch: boolean;
	// Notes that start together are played one after the other, like a strum
	strum: boolean;
}[] = instruments.pitched.map(
	(
		item: (typeof instruments.pitched)[number] & {
			folder?: string;
			effect?: string;
			strum?: boolean;
		}
	) => ({
		id: item.id,
		label: item.label,
		help: item.help,
		octave: item.octave,
		folder: item.folder ?? item.id,
		crunch: item.effect === 'crunch',
		strum: item.strum === true,
		// The notes we have recorded, as note name -> file name
		notes: Object.fromEntries(
			Object.entries(item.notes).flatMap(([note, file]) => (file ? [[note, file]] : []))
		)
	})
);

export const INSTRUMENT_CREDIT: string = instruments.credit;

// Each instrument has 8 note rows, from the top of the grid down to the bottom.
export const NOTE_ROWS = 8;

// The scales to choose from. Each lists its 8 rows, top first, as a note name and how many octaves
// above the instrument's lowest octave it sits. Pentatonic (five notes in each octave) is the
// starting one because any mix of its notes sounds good together.
export const SCALES = [
	{
		id: 'pentatonic',
		label: 'Pentatonic',
		notes: [
			['E', 1],
			['D', 1],
			['C', 1],
			['A', 0],
			['G', 0],
			['E', 0],
			['D', 0],
			['C', 0]
		]
	},
	{
		id: 'major',
		label: 'Major',
		notes: [
			['C', 1],
			['B', 0],
			['A', 0],
			['G', 0],
			['F', 0],
			['E', 0],
			['D', 0],
			['C', 0]
		]
	},
	{
		id: 'minor',
		label: 'Minor',
		notes: [
			['C', 1],
			['A#', 0],
			['G#', 0],
			['G', 0],
			['F', 0],
			['D#', 0],
			['D', 0],
			['C', 0]
		]
	}
] as const;
export type ScaleId = (typeof SCALES)[number]['id'];
export const isScaleId = (value: unknown): value is ScaleId =>
	SCALES.some((item) => item.id === value);

// The note names of the 8 rows (like "E4"), for an instrument whose lowest octave is `octave`
export function scaleNotes(octave: number, scale: ScaleId = 'pentatonic'): string[] {
	const chosen = SCALES.find((item) => item.id === scale) ?? SCALES[0];
	return chosen.notes.map(([letter, up]) => `${letter}${octave + up}`);
}

// Where a sample file can be loaded from, for example `.../instruments/harp/` or `.../drums/`
export const instrumentUrl = (folder: string): string => `${SOUND_HOST}/instruments/${folder}/`;

// The effect knobs, each from 0 to 100. `volume` is the beat's own volume (it can only turn the
// site's volume down, never up); the others add an effect to everything: reverb (a big room),
// echo, a filter that muffles the sound, and crunch (a rough, distorted sound).
export const EFFECTS = [
	{
		id: 'volume',
		label: 'Volume',
		start: 100,
		help: 'How loud the beat is. It can only turn the site volume down, never up.'
	},
	{
		id: 'reverb',
		label: 'Reverb',
		start: 0,
		help: 'Makes it sound as if you are in a big room or a cave.'
	},
	{
		id: 'echo',
		label: 'Echo',
		start: 0,
		help: 'Repeats each sound a little quieter, like shouting across a valley.'
	},
	{
		id: 'filter',
		label: 'Muffle',
		start: 0,
		help: 'Muffles the sound, like hearing music through a wall. It takes away the high, bright sounds.'
	},
	{
		id: 'crunch',
		label: 'Crunch',
		start: 0,
		help: 'Makes the sound rough and fuzzy, like a robot or an old radio.'
	}
] as const;
export type EffectId = (typeof EFFECTS)[number]['id'];
export type Effects = Record<EffectId, number>;

// One instrument. A beat has one to MAX_TRACKS of them; the notes it plays are in the patterns.
export type Track = {
	// One of INSTRUMENTS
	instrument: string;
};
export const MAX_TRACKS = 4;

// One grid: the drums, and for each track its 8 rows of notes (the top row first)
export type Pattern = {
	// Drum ID -> 16 characters of "0" and "1"
	drums: Record<string, string>;
	// One list of 8 rows for each track
	notes: string[][];
};
export const MAX_PATTERNS = 4;
// A song is a list of patterns to play one after another, by number (0 is A, 1 is B ...)
export const MAX_SONG = 8;

export type BeatProject = {
	tempo: number;
	// How much every second step is delayed, from 0 (even) to 50 (a bouncy shuffle)
	swing: number;
	scale: ScaleId;
	// The instruments with notes, at least one
	tracks: Track[];
	// The grids, at least one
	patterns: Pattern[];
	// The order the patterns play in when the song plays. Empty: just the pattern being edited, looping.
	song: number[];
	// How loud each row is, from 0 to 100. A row left out is at 100. The key is a drum ID, or `track-0`,
	// `track-1` ... for the notes of a track.
	levels: Record<string, number>;
	// The effect knobs
	effects: Effects;
};

const emptyRow = '0'.repeat(STEPS);

function cleanRow(value: unknown): string {
	if (typeof value !== 'string') return emptyRow;
	return value.slice(0, STEPS).replace(/[^01]/g, '0').padEnd(STEPS, '0');
}

// Shared with the song data (`song.ts`), so both read numbers and objects the same way
export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
	if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
	return Math.min(max, Math.max(min, Math.round(value)));
}

export const asRecord = (value: unknown): Record<string, unknown> =>
	typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

// A grid of 8 empty note rows
export const blankNotes = (): string[] => Array.from({ length: NOTE_ROWS }, () => emptyRow);

// A track with no notes
export function blankTrack(instrument: string): Track {
	return { instrument };
}

// A pattern with nothing switched on, for this many tracks
export function blankPattern(trackCount: number): Pattern {
	return {
		drums: Object.fromEntries(DRUMS.map((drum) => [drum.id, emptyRow])),
		notes: Array.from({ length: trackCount }, blankNotes)
	};
}

const STARTER_EFFECTS: Effects = { volume: 100, reverb: 0, echo: 0, filter: 0, crunch: 0 };

// A beat to start from: a simple kick, snare and hi-hat pattern
export const STARTER: BeatProject = {
	tempo: 100,
	swing: 0,
	scale: 'pentatonic',
	tracks: [blankTrack('xylophone')],
	patterns: [
		{
			drums: {
				...blankPattern(1).drums,
				kick: '1000001010000010',
				snare: '0000100000001000',
				'hihat-closed': '1010101010101010'
			},
			notes: [blankNotes()]
		}
	],
	song: [],
	levels: {},
	effects: { ...STARTER_EFFECTS }
};

function cleanTrack(value: unknown): Track {
	const sent = asRecord(value);
	const instrument = INSTRUMENTS.some((item) => item.id === sent.instrument)
		? (sent.instrument as string)
		: 'xylophone';
	return { instrument };
}

// `rows` is the 8 rows of a track, as sent
function cleanNotes(rows: unknown): string[] {
	const sent = Array.isArray(rows) ? (rows as unknown[]) : [];
	return Array.from({ length: NOTE_ROWS }, (_, index) => cleanRow(sent[index]));
}

function cleanDrums(value: unknown): Record<string, string> {
	const sent = asRecord(value);
	return Object.fromEntries(DRUMS.map((drum) => [drum.id, cleanRow(sent[drum.id])]));
}

export function cleanEffects(value: unknown): Effects {
	const sent = asRecord(value);
	const effects = { ...STARTER_EFFECTS };
	for (const effect of EFFECTS)
		effects[effect.id] = clampNumber(sent[effect.id], 0, 100, effect.start);
	return effects;
}

// Makes whatever was sent into a safe beat: unknown drums and instruments are dropped, rows are
// 16 characters of "0" and "1", and the numbers are kept in range. Beats saved in the older shapes
// (one instrument, or tracks that held their own notes) become pattern A.
export function cleanBeatProject(value: unknown): BeatProject {
	const record = asRecord(value);
	const sentTracks = Array.isArray(record.tracks)
		? (record.tracks as unknown[])
		: [{ instrument: record.instrument, notes: record.notes }];
	const tracks = sentTracks.slice(0, MAX_TRACKS).map(cleanTrack);
	if (tracks.length === 0) tracks.push(blankTrack('xylophone'));

	let patterns: Pattern[];
	if (Array.isArray(record.patterns) && record.patterns.length > 0) {
		patterns = (record.patterns as unknown[]).slice(0, MAX_PATTERNS).map((item) => {
			const sent = asRecord(item);
			const sentNotes = Array.isArray(sent.notes) ? (sent.notes as unknown[]) : [];
			return {
				drums: cleanDrums(sent.drums),
				notes: tracks.map((_, index) => cleanNotes(sentNotes[index]))
			};
		});
	} else {
		// The older shapes: the drums were at the top and each track held its own notes
		patterns = [
			{
				drums: cleanDrums(record.drums),
				notes: tracks.map((_, index) => cleanNotes(asRecord(sentTracks[index]).notes))
			}
		];
	}

	const song = (Array.isArray(record.song) ? (record.song as unknown[]) : [])
		.slice(0, MAX_SONG)
		.filter(
			(item): item is number =>
				typeof item === 'number' && Number.isInteger(item) && item >= 0 && item < patterns.length
		);

	const sentLevels = asRecord(record.levels);
	const levels: Record<string, number> = {};
	for (const key of [
		...DRUMS.map((drum) => drum.id),
		...tracks.map((_, index) => `track-${index}`)
	]) {
		const level = clampNumber(sentLevels[key], 0, 100, 100);
		if (level !== 100) levels[key] = level;
	}

	return {
		tempo: clampNumber(record.tempo, TEMPO_MIN, TEMPO_MAX, STARTER.tempo),
		swing: clampNumber(record.swing, 0, SWING_MAX, 0),
		scale: isScaleId(record.scale) ? record.scale : 'pentatonic',
		tracks,
		patterns,
		song,
		levels,
		effects: cleanEffects(record.effects)
	};
}

// How many hits a beat has (for the thumbnail and the challenges)
export function countHits(beat: BeatProject): number {
	const rows = beat.patterns.flatMap((pattern) => [
		...Object.values(pattern.drums),
		...pattern.notes.flat()
	]);
	return rows.reduce((total, row) => total + (row.match(/1/g)?.length ?? 0), 0);
}

// Ready-made effect settings to start from. A preset sets reverb, echo, muffle and crunch; it never
// touches the volume.
export const EFFECT_PRESETS: {
	id: string;
	label: string;
	emoji: string;
	effects: Omit<Effects, 'volume'>;
}[] = [
	{ id: 'dry', label: 'Dry', emoji: '🏜️', effects: { reverb: 0, echo: 0, filter: 0, crunch: 0 } },
	{
		id: 'cave',
		label: 'Cave',
		emoji: '🕳️',
		effects: { reverb: 80, echo: 35, filter: 30, crunch: 0 }
	},
	{
		id: 'radio',
		label: 'Old radio',
		emoji: '📻',
		effects: { reverb: 0, echo: 0, filter: 55, crunch: 45 }
	},
	{
		id: 'robot',
		label: 'Robot',
		emoji: '🤖',
		effects: { reverb: 20, echo: 45, filter: 0, crunch: 70 }
	},
	{
		id: 'dreamy',
		label: 'Dreamy',
		emoji: '☁️',
		effects: { reverb: 65, echo: 50, filter: 15, crunch: 0 }
	},
	{
		id: 'underwater',
		label: 'Underwater',
		emoji: '🌊',
		effects: { reverb: 40, echo: 25, filter: 80, crunch: 0 }
	}
];
