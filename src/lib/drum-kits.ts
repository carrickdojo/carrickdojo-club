// The kinds of drum track in Song Maker. A drum track shows the sounds of its kit as rows (and any
// other drum it already has notes for), so a young member sees a few sounds, not all eighteen. All of
// them use the same drum notes, so changing the kit of a track never changes or removes a note. The
// electronic kit plays its five main drums from synthesisers made in the browser (see `DrumRack` in
// `beat-engine.ts`), so it needs no sound files.
import { DRUMS } from '#lib/beat.ts';

export type DrumKit = {
	id: string;
	label: string;
	// One friendly sentence, shown as a tip
	help: string;
	// The picture of one drum that stands for the kit (see DrumGlyph)
	glyph: string;
	// The drums it shows as rows
	drums: string[];
	// Its main drums are played from synthesisers
	electronic?: boolean;
};

export const DRUM_KITS: DrumKit[] = [
	{
		id: 'all',
		label: 'All sounds',
		help: 'Every drum and percussion sound we have. It shows the three main drums, and a button shows the rest.',
		glyph: 'snare',
		drums: DRUMS.map((drum) => drum.id)
	},
	{
		id: 'drums',
		label: 'Drum kit',
		help: 'Kick, snare, hi-hats and a clap: the beat of most songs.',
		glyph: 'kick',
		drums: ['kick', 'snare', 'hihat-closed', 'hihat-open', 'clap']
	},
	{
		id: 'world',
		label: 'World percussion',
		help: 'Congas, bongos, a cajon and other hand drums from around the world.',
		glyph: 'conga',
		drums: ['conga', 'bongo', 'darbuka', 'cajon', 'frame-drum', 'claves']
	},
	{
		id: 'bells',
		label: 'Shakers and bells',
		help: 'Shakers, a tambourine, a cowbell and other small sounds that sparkle on top of a beat.',
		glyph: 'tambourine',
		drums: ['shaker', 'tambourine', 'triangle', 'cowbell', 'woodblock', 'guiro', 'gong']
	},
	{
		id: 'electronic',
		label: 'Electronic drums',
		help: 'Drum machine sounds made by the computer: a deep kick, a snappy snare, crisp hi-hats and a clap.',
		glyph: 'clap',
		drums: ['kick', 'snare', 'hihat-closed', 'hihat-open', 'clap'],
		electronic: true
	}
];

export const isKit = (id: unknown): id is string => DRUM_KITS.some((kit) => kit.id === id);
// The kit of a track: a track from before kits has none, which is "All sounds"
export const kitOf = (id?: string): DrumKit =>
	DRUM_KITS.find((kit) => kit.id === id) ?? DRUM_KITS[0];

// The drums that the electronic kit makes itself (the others still play from their sound files)
export const SYNTH_DRUMS = ['kick', 'snare', 'hihat-closed', 'hihat-open', 'clap'];

// An even rhythm: `hits` hits spread as evenly as they can be over `steps` steps, the first on step
// 0, and all moved on by `turn` steps. It gives the step numbers that get a hit.
export function evenRhythm(hits: number, steps: number, turn = 0): number[] {
	const count = Math.max(0, Math.min(steps, Math.round(hits)));
	return Array.from(
		{ length: count },
		(_, hit) => (((Math.floor((hit * steps) / count) + turn) % steps) + steps) % steps
	).sort((a, b) => a - b);
}
