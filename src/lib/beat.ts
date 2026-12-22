// The beat maker's data: what a saved beat holds, the drums and instruments to pick from, and how a
// saved beat is checked. Used by the server (to check what is saved) and the browser (the beat
// maker). It holds no secrets and imports nothing but the instrument list.
//
// A beat is a grid of 16 steps. Each row is one drum, or one note of the chosen instrument. A row is
// saved as text of 16 characters: "1" for a hit and "0" for a rest, so a whole beat is small.
import instruments from '../content/instruments.json';
import { SOUND_HOST } from '#lib/sound-library.ts';

export const STEPS = 16;
export const TEMPO_MIN = 60;
export const TEMPO_MAX = 180;
export const SWING_MAX = 50;

// The drums, in the order the grid shows them. Each has a file in the sounds bucket.
export const DRUMS: { id: string; label: string }[] = instruments.drums;

// The instruments that play notes. `octave` is where the 8 rows of notes start, and `notes` says
// which sample file holds each note we have recorded (the player stretches them to reach the rest).
export const INSTRUMENTS: {
	id: string;
	label: string;
	octave: number;
	notes: Record<string, string>;
}[] = instruments.pitched.map((item) => ({
	id: item.id,
	label: item.label,
	octave: item.octave,
	// The notes we have recorded, as note name -> file name
	notes: Object.fromEntries(
		Object.entries(item.notes).flatMap(([note, file]) => (file ? [[note, file]] : []))
	)
}));

export const INSTRUMENT_CREDIT: string = instruments.credit;

// The 8 note rows, from the top of the grid down to the bottom. A pentatonic scale (five notes in
// each octave) is used because any mix of its notes sounds good together.
export const SCALE = ['E', 'D', 'C', 'A', 'G', 'E', 'D', 'C'];
export function scaleNotes(octave: number): string[] {
	// The first three rows are the upper octave, the others the lower one
	return SCALE.map((letter, index) => `${letter}${index < 3 ? octave + 1 : octave}`);
}

// Where a sample file can be loaded from, for example `.../instruments/harp/` or `.../drums/`
export const instrumentUrl = (folder: string): string => `${SOUND_HOST}/instruments/${folder}/`;

// The effect knobs, each from 0 to 100. `volume` is the beat's own volume (it can only turn the
// site's volume down, never up); the others add an effect to everything: reverb (a big room),
// echo, a filter that muffles the sound, and crunch (a rough, distorted sound).
export const EFFECTS = [
	{ id: 'volume', label: 'Volume', start: 100 },
	{ id: 'reverb', label: 'Reverb', start: 0 },
	{ id: 'echo', label: 'Echo', start: 0 },
	{ id: 'filter', label: 'Muffle', start: 0 },
	{ id: 'crunch', label: 'Crunch', start: 0 }
] as const;
export type EffectId = (typeof EFFECTS)[number]['id'];
export type Effects = Record<EffectId, number>;

// One instrument and its 8 rows of notes. A beat has one to MAX_TRACKS of them.
export type Track = {
	// One of INSTRUMENTS
	instrument: string;
	// 8 rows of 16 characters, the top row first
	notes: string[];
};
export const MAX_TRACKS = 4;

export type BeatProject = {
	tempo: number;
	// How much every second step is delayed, from 0 (even) to 50 (a bouncy shuffle)
	swing: number;
	// Drum ID -> 16 characters of "0" and "1"
	drums: Record<string, string>;
	// The instruments with notes, at least one
	tracks: Track[];
	// The effect knobs
	effects: Effects;
};

const emptyRow = '0'.repeat(STEPS);

function cleanRow(value: unknown): string {
	if (typeof value !== 'string') return emptyRow;
	return value.slice(0, STEPS).replace(/[^01]/g, '0').padEnd(STEPS, '0');
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
	if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
	return Math.min(max, Math.max(min, Math.round(value)));
}

// A track with no notes
export function blankTrack(instrument: string): Track {
	return { instrument, notes: SCALE.map(() => emptyRow) };
}

// A beat to start from: a simple kick, snare and hi-hat pattern
export const STARTER: BeatProject = {
	tempo: 100,
	swing: 0,
	drums: {
		kick: '1000001010000010',
		snare: '0000100000001000',
		'hihat-closed': '1010101010101010'
	},
	tracks: [blankTrack('xylophone')],
	effects: { volume: 100, reverb: 0, echo: 0, filter: 0, crunch: 0 }
};

function cleanTrack(value: unknown): Track {
	const sent =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const sentNotes = Array.isArray(sent.notes) ? (sent.notes as unknown[]) : [];
	const instrument = INSTRUMENTS.some((item) => item.id === sent.instrument)
		? (sent.instrument as string)
		: 'xylophone';
	return { instrument, notes: SCALE.map((_, index) => cleanRow(sentNotes[index])) };
}

function cleanEffects(value: unknown): Effects {
	const sent =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const effects = { ...STARTER_EFFECTS };
	for (const effect of EFFECTS)
		effects[effect.id] = clampNumber(sent[effect.id], 0, 100, effect.start);
	return effects;
}
const STARTER_EFFECTS: Effects = { volume: 100, reverb: 0, echo: 0, filter: 0, crunch: 0 };

// Makes whatever was sent into a safe beat: unknown drums and instruments are dropped, rows are
// 16 characters of "0" and "1", and the numbers are kept in range.
export function cleanBeatProject(value: unknown): BeatProject {
	const record =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const sentDrums =
		typeof record.drums === 'object' && record.drums !== null
			? (record.drums as Record<string, unknown>)
			: {};
	const drums: Record<string, string> = {};
	for (const drum of DRUMS) drums[drum.id] = cleanRow(sentDrums[drum.id]);
	// Beats saved before tracks existed have one `instrument` and one list of `notes`
	const sentTracks = Array.isArray(record.tracks)
		? (record.tracks as unknown[])
		: [{ instrument: record.instrument, notes: record.notes }];
	const tracks = sentTracks.slice(0, MAX_TRACKS).map(cleanTrack);
	if (tracks.length === 0) tracks.push(blankTrack('xylophone'));
	return {
		tempo: clampNumber(record.tempo, TEMPO_MIN, TEMPO_MAX, STARTER.tempo),
		swing: clampNumber(record.swing, 0, SWING_MAX, 0),
		drums,
		tracks,
		effects: cleanEffects(record.effects)
	};
}

// How many hits a beat has (for the thumbnail and the challenges)
export function countHits(beat: BeatProject): number {
	const rows = [...Object.values(beat.drums), ...beat.tracks.flatMap((track) => track.notes)];
	return rows.reduce((total, row) => total + (row.match(/1/g)?.length ?? 0), 0);
}
