// The sound lab's data: the four things a member can change about a plain tone (its wave shape,
// pitch, volume and speed), how the tone is made, and the words that explain it. Used by the
// browser and by the challenge checks. It holds no secrets and imports only the sound engine's
// constants.
//
// The lab makes a simple, steady tone so the link between what you SEE and what you HEAR is
// clear:
//   pitch  = how many waves there are each second (more waves, higher sound)
//   volume = how TALL the waves are
//   speed  = how fast the sound is played (faster squeezes the waves together, so it is higher and
//            shorter, like a tape played too fast)
import { SAMPLE_RATE } from '#lib/audio.ts';

// How tall a wave at 100% volume is, as a share of the loudest the speaker can do. The same quiet
// level the effect maker uses.
export const LAB_LEVEL = 0.3;

export const LAB_SHAPES = [
	{ id: 'sine', label: 'Sine', help: 'Smooth and round. The purest sound, like a whistle.' },
	{ id: 'triangle', label: 'Triangle', help: 'Pointed. A little brighter than a sine.' },
	{
		id: 'square',
		label: 'Square',
		help: 'Flat top and bottom. A buzzy beep, like an old video game.'
	},
	{
		id: 'saw',
		label: 'Saw',
		help: 'A ramp that drops straight down. Bright and buzzing, like a trumpet.'
	}
] as const;

export type LabShape = (typeof LAB_SHAPES)[number]['id'];

export type LabSettings = {
	shape: LabShape;
	// Waves each second (hertz)
	frequency: number;
	// How tall the waves are, 0 to 100
	volume: number;
	// How fast it is played: 1 is as made, 2 is twice as fast
	speed: number;
	// How long the tone is, before the speed changes it
	seconds: number;
};

export const DEFAULT_LAB: LabSettings = {
	shape: 'sine',
	frequency: 220,
	volume: 50,
	speed: 1,
	seconds: 1
};

// The limits of each slider
export const LAB_LIMITS = {
	frequency: { min: 55, max: 1760 },
	volume: { min: 0, max: 100 },
	speed: { min: 0.25, max: 4 },
	seconds: { min: 0.5, max: 3 }
} as const;

// How much of the tone to show in the picture, in thousandths of a second (milliseconds)
export const ZOOMS = [5, 10, 20, 50, 100] as const;

const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, value));

// Makes anything into settings that are safe to use: a missing or wrong value becomes the starting
// value, and a number is moved inside its slider's range
export function cleanLab(value: unknown): LabSettings {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const out: LabSettings = { ...DEFAULT_LAB };
	if (LAB_SHAPES.some((shape) => shape.id === input.shape)) out.shape = input.shape as LabShape;
	for (const key of ['frequency', 'volume', 'speed', 'seconds'] as const) {
		const wanted = input[key];
		if (typeof wanted === 'number' && Number.isFinite(wanted))
			out[key] = clamp(wanted, LAB_LIMITS[key].min, LAB_LIMITS[key].max);
	}
	return out;
}

// The height of a wave at this point in its cycle. `phase` goes from 0 to 1 and then starts again.
// The answer goes from -1 to 1.
export function wavePoint(shape: LabShape, phase: number): number {
	if (shape === 'sine') return Math.sin(phase * Math.PI * 2);
	if (shape === 'triangle') return 1 - 4 * Math.abs(phase - 0.5);
	if (shape === 'square') return phase < 0.5 ? 1 : -1;
	return 1 - 2 * phase; // saw: starts at the top and drops straight down
}

// Makes the tone as numbers. `fade` is a very short fade in and out (5 thousandths of a second), so
// the speaker is not clicked at the start and end. The picture leaves it out.
export function toneSamples(
	settings: LabSettings,
	seconds: number,
	frequency: number,
	fade: boolean
): Float32Array {
	const length = Math.max(0, Math.round(seconds * SAMPLE_RATE));
	const out = new Float32Array(length);
	const height = (settings.volume / 100) * LAB_LEVEL;
	const fadeSteps = Math.round(0.005 * SAMPLE_RATE);
	let phase = 0;
	for (let i = 0; i < length; i++) {
		let value = wavePoint(settings.shape, phase) * height;
		if (fade) value *= Math.min(1, i / fadeSteps, (length - 1 - i) / fadeSteps);
		out[i] = value;
		phase = (phase + frequency / SAMPLE_RATE) % 1;
	}
	return out;
}

// The sound that Play plays: the tone, at the pitch and length the sliders say. (The speed is
// applied as it is played; see `heard` below.)
export const labSamples = (settings: LabSettings): Float32Array =>
	toneSamples(settings, settings.seconds, settings.frequency, true);

// What the ear gets once the speed is counted: how many waves each second, and how long it lasts
export function heard(settings: LabSettings): { frequency: number; seconds: number } {
	return {
		frequency: settings.frequency * settings.speed,
		seconds: settings.seconds / settings.speed
	};
}

// The same tone played at its speed, as a new list of numbers (for the WAV file, so the file matches
// what was heard). It reads along the tone `speed` steps at a time, blending the two nearest numbers.
export function atSpeed(samples: Float32Array, speed: number): Float32Array {
	const length = Math.floor(samples.length / speed);
	const out = new Float32Array(length);
	for (let i = 0; i < length; i++) {
		const at = i * speed;
		const from = Math.floor(at);
		const next = Math.min(from + 1, samples.length - 1);
		out[i] = samples[from] + (samples[next] - samples[from]) * (at - from);
	}
	return out;
}

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// The musical note nearest to a pitch, such as "A4" for 440 waves a second, and how near it is
export function noteName(frequency: number): string {
	if (!(frequency > 0)) return '';
	const exact = 69 + 12 * Math.log2(frequency / 440);
	const midi = Math.round(exact);
	const octave = Math.floor(midi / 12) - 1;
	const name = `${NOTES[((midi % 12) + 12) % 12]}${octave}`;
	const cents = Math.round((exact - midi) * 100);
	if (Math.abs(cents) < 10) return name;
	return `${name}, a little ${cents > 0 ? 'high' : 'low'}`;
}
