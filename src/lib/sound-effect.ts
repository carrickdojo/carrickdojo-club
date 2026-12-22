// The sound effect maker's data: what a "recipe" for a sound holds, what each slider is called, the
// ready-made sounds to start from, and how a saved recipe is checked. Used by the server (to check
// what is saved) and the browser (the maker). It holds no secrets and imports nothing but types.
//
// A recipe is a handful of numbers. `buildSamples` (src/lib/audio.ts) turns them into sound.

// The numbers in a recipe. Time is in seconds, pitch in hertz (waves each second).
export type EffectParams = {
	// How loud, from 0 to 1
	volume: number;
	// PITCH
	frequency: number; // the starting pitch
	slide: number; // slides the pitch up (+) or down (-) as the sound plays
	deltaSlide: number; // makes the slide speed up (+) or slow down (-)
	pitchJump: number; // a sudden jump in pitch, up (+) or down (-)
	pitchJumpTime: number; // how long to wait before the jump
	// SHAPE
	shape: number; // 0 to 5, see SHAPES
	shapeCurve: number; // rounds or sharpens the wave
	noise: number; // roughens the wave
	modulation: number; // wobbles the pitch quickly
	// TIME
	attack: number; // how long it takes to fade in
	decay: number; // how long it takes to settle after the start
	sustain: number; // how long it holds
	release: number; // how long it takes to fade out
	sustainVolume: number; // how loud the held part is
	// EXTRAS
	repeatTime: number; // starts the pitch again every so often
	tremolo: number; // wobbles the volume (needs "Repeat every")
	bitCrush: number; // a crunchy, old-game sound
	delay: number; // an echo
	filter: number; // + muffles the sound, - makes it thin
};

export const DEFAULT_EFFECT: EffectParams = {
	volume: 0.8,
	frequency: 440,
	slide: 0,
	deltaSlide: 0,
	pitchJump: 0,
	pitchJumpTime: 0,
	shape: 0,
	shapeCurve: 1,
	noise: 0,
	modulation: 0,
	attack: 0.01,
	decay: 0,
	sustain: 0.1,
	release: 0.2,
	sustainVolume: 1,
	repeatTime: 0,
	tremolo: 0,
	bitCrush: 0,
	delay: 0,
	filter: 0
};

// The wave shapes, in the order the maker uses them (0 to 5)
export const SHAPES = [
	{ id: 0, label: 'Smooth (sine)', help: 'A pure, round sound, like a whistle.' },
	{ id: 1, label: 'Soft (triangle)', help: 'A gentle sound, a little brighter than smooth.' },
	{ id: 2, label: 'Buzzy (saw)', help: 'A bright, buzzing sound, like a trumpet or a laser.' },
	{ id: 3, label: 'Harsh (tan)', help: 'A rough, scratchy sound.' },
	{
		id: 4,
		label: 'Noise',
		help: 'A crackling sound with no clear pitch, like wind or an explosion.'
	},
	{ id: 5, label: 'Beepy (square)', help: 'The beep of an old video game.' }
] as const;

// ---- the sliders ----

export type ControlGroup = 'pitch' | 'shape' | 'time' | 'extras';

export const GROUPS: { id: ControlGroup; label: string; help: string }[] = [
	{ id: 'pitch', label: 'Pitch', help: 'How high or low the sound is, and how that changes.' },
	{ id: 'shape', label: 'Shape', help: 'What kind of sound it is.' },
	{ id: 'time', label: 'Time', help: 'How the sound starts, holds and stops.' },
	{ id: 'extras', label: 'Extras', help: 'Echoes, wobbles and old-game crunch.' }
];

export type Control = {
	id: keyof EffectParams;
	label: string;
	help: string;
	group: ControlGroup;
	min: number;
	max: number;
	step: number;
	// What the number means, shown after it
	unit?: string;
};

// Every slider. `min` and `max` are also the limits checked when a project is saved. The time
// sliders add up to at most 27 seconds, which is inside the 30 second limit.
export const CONTROLS: Control[] = [
	{
		id: 'frequency',
		label: 'Pitch',
		help: 'How many waves each second. More waves make a higher sound.',
		group: 'pitch',
		min: 20,
		max: 3000,
		step: 1,
		unit: 'Hz'
	},
	{
		id: 'slide',
		label: 'Slide',
		help: 'Moves the pitch while the sound plays. Above 0 it goes up, like a power-up. Below 0 it goes down, like a laser.',
		group: 'pitch',
		min: -20,
		max: 20,
		step: 0.1
	},
	{
		id: 'deltaSlide',
		label: 'Slide speeds up',
		help: 'Makes the slide speed up (above 0) or slow down (below 0) as the sound plays. It does nothing if Slide is 0.',
		group: 'pitch',
		min: -50,
		max: 50,
		step: 0.5
	},
	{
		id: 'pitchJump',
		label: 'Jump',
		help: 'One sudden step in pitch, up (above 0) or down (below 0). Coin sounds in games use it.',
		group: 'pitch',
		min: -1500,
		max: 1500,
		step: 10,
		unit: 'Hz'
	},
	{
		id: 'pitchJumpTime',
		label: 'Jump after',
		help: 'How far into the sound the jump happens. Does nothing if Jump is 0.',
		group: 'pitch',
		min: 0,
		max: 1,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'shapeCurve',
		label: 'Edge',
		help: 'Bends the wave: low is rounder and softer, high is sharper and buzzier. Look at the picture as you move it.',
		group: 'shape',
		min: 0,
		max: 3,
		step: 0.05
	},
	{
		id: 'noise',
		label: 'Roughness',
		help: 'Mixes in random crackle, like static. Turn it up for explosions and wind.',
		group: 'shape',
		min: 0,
		max: 1,
		step: 0.01
	},
	{
		id: 'modulation',
		label: 'Pitch wobble',
		help: 'Shakes the pitch very quickly, like a robot voice or a siren.',
		group: 'shape',
		min: 0,
		max: 100,
		step: 1
	},
	{
		id: 'attack',
		label: 'Fade in',
		help: 'How long the sound takes to grow from silence to its loudest. A tiny fade in stops a click at the start.',
		group: 'time',
		min: 0,
		max: 3,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'decay',
		label: 'Settle',
		help: 'After the loudest moment, how long it takes to drop to the Held volume. See the Volume over time picture.',
		group: 'time',
		min: 0,
		max: 3,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'sustain',
		label: 'Hold',
		help: 'How long the sound stays at the Held volume before it starts to fade out.',
		group: 'time',
		min: 0,
		max: 10,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'release',
		label: 'Fade out',
		help: 'How long it takes to fade from the Held volume to silence. Longer sounds like a rumble.',
		group: 'time',
		min: 0,
		max: 10,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'sustainVolume',
		label: 'Held volume',
		help: 'How loud the Hold part is, compared with the loudest moment. 1 means just as loud.',
		group: 'time',
		min: 0,
		max: 1,
		step: 0.01
	},
	{
		id: 'repeatTime',
		label: 'Repeat every',
		help: 'Starts the pitch over every so often, like a siren. 0 means it never repeats.',
		group: 'extras',
		min: 0,
		max: 1,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'tremolo',
		label: 'Volume wobble',
		help: 'Makes the volume pulse up and down. It needs "Repeat every" to be above 0.',
		group: 'extras',
		min: 0,
		max: 1,
		step: 0.01
	},
	{
		id: 'bitCrush',
		label: 'Crunch',
		help: 'Rounds the wave into rough steps, like an old game console. Higher is crunchier.',
		group: 'extras',
		min: 0,
		max: 1,
		step: 0.01
	},
	{
		id: 'delay',
		label: 'Echo',
		help: 'Adds an echo after the sound. It makes the whole sound last longer.',
		group: 'extras',
		min: 0,
		max: 1,
		step: 0.01,
		unit: 's'
	},
	{
		id: 'filter',
		label: 'Muffle or thin',
		help: 'Above 0 muffles the sound, like a hand over a speaker. Below 0 makes it thin and tinny.',
		group: 'extras',
		min: -5000,
		max: 5000,
		step: 50,
		unit: 'Hz'
	}
];

// The loudness has its own slider, shown with the buttons
export const VOLUME_CONTROL: Control = {
	id: 'volume',
	label: 'Loudness',
	help: 'How loud this sound is. It is separate from your own site volume (Account, then Comfort).',
	group: 'time',
	min: 0,
	max: 1,
	step: 0.01
};

// ---- length ----

// The longest a sound can be (club rule). The same limit is used by every sound tool.
export const MAX_SOUND_SECONDS = 30;

// The length a sound for a web page should stay under. Longer sounds work, but they make the page
// big and slow to open. (Used by "Insert sound" for web pages, later.)
export const WEB_PAGE_SECONDS = 3;

// How long a sound lasts, in seconds: the fade in, settle, hold and fade out, and the echo
export function effectSeconds(effect: EffectParams): number {
	return (
		Math.max(effect.attack, 9 / 44100) +
		effect.decay +
		effect.sustain +
		effect.release +
		effect.delay
	);
}

// ---- checking ----

const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, value));

// Makes anything into a recipe that is safe to play: a missing or wrong value becomes the starting
// value, a number outside its slider's range is moved to the nearest end, and the whole sound is
// kept to 30 seconds. Used for saved projects and for anything sent to the server.
export function cleanEffect(value: unknown): EffectParams {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const out: EffectParams = { ...DEFAULT_EFFECT };
	for (const control of [...CONTROLS, VOLUME_CONTROL]) {
		const wanted = input[control.id];
		if (typeof wanted === 'number' && Number.isFinite(wanted))
			out[control.id] = clamp(wanted, control.min, control.max);
	}
	const shape = input.shape;
	if (typeof shape === 'number' && Number.isFinite(shape))
		out.shape = clamp(Math.round(shape), 0, SHAPES.length - 1);

	// Keep the whole sound to the limit by shortening the longest parts first
	let over = effectSeconds(out) - MAX_SOUND_SECONDS;
	for (const part of ['sustain', 'release', 'decay', 'attack', 'delay'] as const) {
		if (over <= 0) break;
		const cut = Math.min(out[part], over);
		out[part] -= cut;
		over -= cut;
	}
	return out;
}

// What a sound project stores: one recipe. (Later versions can add more, so check with this.)
export type SoundProject = { effect: EffectParams };

// The recipe a new sound project starts with: a short, friendly beep
export const STARTER: SoundProject = {
	effect: { ...DEFAULT_EFFECT, sustain: 0.1, release: 0.25 }
};

// Makes saved or submitted data safe to use. A damaged project opens as the starter.
export function cleanSoundProject(value: unknown): SoundProject {
	const record =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	return { effect: cleanEffect(record.effect) };
}

// ---- ready-made sounds ----

// Each is a few numbers on top of the starting recipe. Pick one to hear it, then change the sliders
// to see what each does.
export const PRESETS: { id: string; label: string; effect: Partial<EffectParams> }[] = [
	{
		id: 'beep',
		label: 'Beep',
		effect: { frequency: 880, attack: 0.01, sustain: 0.08, release: 0.12 }
	},
	{
		id: 'coin',
		label: 'Coin',
		effect: {
			frequency: 988,
			shape: 5,
			volume: 0.5,
			attack: 0.005,
			sustain: 0.1,
			release: 0.2,
			pitchJump: 330,
			pitchJumpTime: 0.07
		}
	},
	{
		id: 'jump',
		label: 'Jump',
		effect: { frequency: 250, shape: 0, slide: 2.4, attack: 0.01, sustain: 0.08, release: 0.2 }
	},
	{
		id: 'laser',
		label: 'Laser',
		effect: {
			frequency: 1500,
			shape: 2,
			volume: 0.6,
			slide: -8,
			attack: 0.005,
			sustain: 0.06,
			release: 0.25
		}
	},
	{
		id: 'powerup',
		label: 'Power-up',
		effect: {
			frequency: 330,
			shape: 1,
			slide: 1.5,
			repeatTime: 0.1,
			attack: 0.01,
			sustain: 0.35,
			release: 0.2
		}
	},
	{
		id: 'hit',
		label: 'Hit',
		effect: { frequency: 200, shape: 4, slide: -2, attack: 0.002, sustain: 0.02, release: 0.14 }
	},
	{
		id: 'explosion',
		label: 'Explosion',
		effect: {
			frequency: 80,
			shape: 4,
			noise: 0.3,
			volume: 0.7,
			attack: 0.01,
			decay: 0.1,
			sustain: 0.2,
			sustainVolume: 0.7,
			release: 0.9,
			filter: 1500
		}
	},
	{
		id: 'retro',
		label: 'Retro',
		effect: {
			frequency: 440,
			shape: 5,
			volume: 0.5,
			bitCrush: 0.3,
			slide: 0.5,
			attack: 0.01,
			sustain: 0.2,
			release: 0.2
		}
	}
];

// A preset as a full recipe
export const presetEffect = (id: string): EffectParams =>
	cleanEffect({ ...DEFAULT_EFFECT, ...PRESETS.find((preset) => preset.id === id)?.effect });

// A surprise: a ready-made sound with every slider nudged a little, or a lot. `random` gives a
// number from 0 to 1 (it can be replaced in tests).
export function surprise(random: () => number = Math.random): EffectParams {
	const base = PRESETS[Math.floor(random() * PRESETS.length)];
	const recipe = { ...DEFAULT_EFFECT, ...base.effect } as Record<string, number>;
	for (const control of CONTROLS) {
		// Keep the time sliders short so the surprise is not very long
		const range =
			(control.group === 'time' ? Math.min(control.max, 0.6) : control.max) - control.min;
		const nudge = (random() - 0.5) * range * 0.25;
		recipe[control.id] = (recipe[control.id] ?? 0) + nudge;
	}
	return cleanEffect(recipe);
}
