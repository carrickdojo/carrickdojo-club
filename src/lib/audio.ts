// The sound engine: turn a recipe for a sound into numbers, play the numbers, draw them and save them
// as a file. The effect maker and the sound lab both use it. It imports nothing from the site, and
// nothing here talks to a server: sounds are made and played in the member's browser.
//
// A SOUND IS A LONG LIST OF NUMBERS. A computer cannot play a smooth wave, so it plays 44,100
// tiny steps every second (the "sample rate"). Each step is a number from -1 to 1: how far the
// speaker cone is pushed out or pulled in at that moment. That list of numbers is a "sample list".
// It is how a computer stores sound, and it is what the WAV file holds.
//
// The sound maker (`buildSamples`) is a TypeScript port of ZzFX Micro by Frank Force (MIT licence).
// ZzFX is a tiny sound maker made for small games: https://github.com/KilledByAPixel/ZzFX
// ZzFX's licence, which we must keep with any copy of its code:
//
//   MIT License. Copyright (c) 2019 Frank Force.
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without
//   restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
//   Software is furnished to do so, subject to the following conditions: the above copyright notice
//   and this permission notice shall be included in all copies or substantial portions of the
//   Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
//
// What we changed: the settings have names instead of a list of numbers, there is no random
// pitch (so what you see, hear and save is always the same sound), and the numbers are made
// without playing them, so we can draw them and save them.
import { MAX_SOUND_SECONDS, type EffectParams } from '#lib/sound-effect.ts';

// How many steps there are in each second of sound
export const SAMPLE_RATE = 44100;

// ZzFX's own quietening: its loudest sound only reaches 0.3 of the way to the top (-10 dB), which
// leaves room for echoes and for people's ears.
const LEVEL = 0.3;

// ---- making the numbers ----

// Makes the sample list for a recipe. The loop below makes one number for each step of time.
export function buildSamples(p: EffectParams): Float32Array {
	const PI2 = Math.PI * 2;
	const sign = (value: number): number => (value < 0 ? -1 : 1);

	// Turn the settings into "steps" and "radians per step", which is what the loop works in
	const minAttack = 9; // at least 9 steps, so a sound that starts at once does not click
	const attack = Math.round(p.attack * SAMPLE_RATE) || minAttack;
	const decay = p.decay * SAMPLE_RATE;
	const sustain = p.sustain * SAMPLE_RATE;
	const release = p.release * SAMPLE_RATE;
	const delay = p.delay * SAMPLE_RATE;
	const length = Math.min(
		Math.floor(attack + decay + sustain + release + delay),
		MAX_SOUND_SECONDS * SAMPLE_RATE
	);

	let slide = (p.slide * 500 * PI2) / SAMPLE_RATE / SAMPLE_RATE;
	const startSlide = slide;
	const deltaSlide = (p.deltaSlide * 500 * PI2) / SAMPLE_RATE ** 3;
	let frequency = (p.frequency * PI2) / SAMPLE_RATE;
	let startFrequency = frequency;
	const modulation = (p.modulation * PI2) / SAMPLE_RATE;
	const pitchJump = (p.pitchJump * PI2) / SAMPLE_RATE;
	const pitchJumpTime = p.pitchJumpTime * SAMPLE_RATE;
	const repeatTime = Math.floor(p.repeatTime * SAMPLE_RATE);
	const crushEvery = Math.floor(p.bitCrush * 100);

	// A low-pass or high-pass filter (the "Muffle" setting). It is a "biquad" filter: each new number
	// is made from the last two numbers in and the last two numbers out.
	const quality = 2;
	const w = (PI2 * Math.abs(p.filter) * 2) / SAMPLE_RATE;
	const cos = Math.cos(w);
	const alpha = Math.sin(w) / 2 / quality;
	const a0 = 1 + alpha;
	const a1 = (-2 * cos) / a0;
	const a2 = (1 - alpha) / a0;
	const b0 = (1 + sign(p.filter) * cos) / 2 / a0;
	const b1 = -(sign(p.filter) + cos) / a0;
	const b2 = b0;
	let x1 = 0;
	let x2 = 0;
	let y1 = 0;
	let y2 = 0;

	const out = new Float32Array(Math.max(0, length));
	let modOffset = 0; // how far through the pitch wobble we are
	let repeat = 0; // how far through the repeat we are
	let crush = 0; // counts steps for the crunch
	let jump = 1; // counts steps until the pitch jump
	let t = 0; // the wave's position (an angle, in radians)
	let s = 0; // the number made for this step

	for (let i = 0; i < length; i++) {
		// Crunch: only make a new number every few steps, and hold the last one in between
		crush++;
		if (crushEvery === 0 || crush % crushEvery === 0) {
			// 1. The wave shape: where in its cycle are we, and what height is the wave there?
			if (p.shape === 0) s = Math.sin(t);
			else if (p.shape === 1) s = 1 - 4 * Math.abs(Math.round(t / PI2) - t / PI2);
			else if (p.shape === 2) s = 1 - (((((2 * t) / PI2) % 2) + 2) % 2);
			else if (p.shape === 3) s = Math.max(Math.min(Math.tan(t), 1), -1);
			else if (p.shape === 4) s = Math.sin(t ** 3);
			else s = (t / PI2) % 1 < p.shapeCurve / 2 ? 1 : -1;

			// 2. Volume wobble (tremolo) and the curve of the wave
			const wobble =
				repeatTime > 0 ? 1 - p.tremolo + p.tremolo * Math.sin((PI2 * i) / repeatTime) : 1;
			const curved = p.shape > 4 ? s : sign(s) * Math.abs(s) ** p.shapeCurve;

			// 3. The volume envelope: attack (fade in), decay (settle), sustain (hold), release (fade out)
			let envelope: number;
			if (i < attack) envelope = i / attack;
			else if (i < attack + decay) envelope = 1 - ((i - attack) / decay) * (1 - p.sustainVolume);
			else if (i < attack + decay + sustain) envelope = p.sustainVolume;
			else if (i < length - delay) envelope = ((length - i - delay) / release) * p.sustainVolume;
			else envelope = 0;
			s = wobble * curved * envelope;

			// 4. Echo: mix in what was heard a moment ago
			if (delay) {
				const earlier = delay > i ? 0 : out[Math.trunc(i - delay)];
				const fade = i < length - delay ? 1 : (length - i) / delay;
				s = s / 2 + (delay > i ? 0 : fade * (earlier / 2));
			}

			// 5. Filter
			if (p.filter) {
				const y = b2 * x2 + b1 * x1 + b0 * s - a2 * y2 - a1 * y1;
				x2 = x1;
				x1 = s;
				y2 = y1;
				y1 = y;
				s = y;
			}
		}
		// What is kept here has not been made louder or quieter yet; the volume comes at the end
		out[i] = s;

		// Move the wave on a step. The frequency can slide, wobble and be roughened with noise.
		slide += deltaSlide;
		frequency += slide;
		const f = frequency * Math.cos(modulation * modOffset++);
		t += f + f * p.noise * (((i * i * PI2) % 2) - 1);

		// A pitch jump: after a set time the pitch goes up or down at once
		if (jump && ++jump > pitchJumpTime) {
			frequency += pitchJump;
			startFrequency += pitchJump;
			jump = 0;
		}
		// Repeat: start the pitch again from the beginning, every so often
		if (repeatTime && ++repeat % repeatTime === 0) {
			frequency = startFrequency;
			slide = startSlide;
			jump ||= 1;
		}
	}

	// Last step: the loudness, and a check that no number is outside -1 to 1 or "not a number"
	const volume = p.volume * LEVEL;
	for (let i = 0; i < out.length; i++) {
		const v = out[i] * volume;
		out[i] = Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
	}
	return out;
}

// How long a sample list lasts, in seconds
export const secondsOf = (samples: Float32Array): number => samples.length / SAMPLE_RATE;

// ---- drawing ----

// Squeezes a long sample list into `columns` slim columns for drawing: for each column, the lowest
// and the highest number in it. Drawing one tall thin bar for each column gives the wave's outline.
export function peaks(samples: Float32Array, columns: number): { min: number; max: number }[] {
	const result: { min: number; max: number }[] = [];
	if (columns <= 0) return result;
	const per = samples.length / columns;
	for (let c = 0; c < columns; c++) {
		const from = Math.floor(c * per);
		const to = Math.max(from + 1, Math.floor((c + 1) * per));
		let min = 0;
		let max = 0;
		for (let i = from; i < to && i < samples.length; i++) {
			if (samples[i] < min) min = samples[i];
			if (samples[i] > max) max = samples[i];
		}
		result.push({ min, max });
	}
	return result;
}

// ---- saving a WAV file ----

// Writes the numbers as a WAV file: a 44-byte heading that says "this is sound, mono, 44,100 steps
// a second, 16 bits each", then every number as a whole number from -32768 to 32767.
export function toWav(samples: Float32Array, rate = SAMPLE_RATE): ArrayBuffer {
	const bytes = 44 + samples.length * 2;
	const buffer = new ArrayBuffer(bytes);
	const view = new DataView(buffer);
	const text = (offset: number, word: string): void => {
		for (let i = 0; i < word.length; i++) view.setUint8(offset + i, word.charCodeAt(i));
	};
	text(0, 'RIFF');
	view.setUint32(4, bytes - 8, true);
	text(8, 'WAVE');
	text(12, 'fmt ');
	view.setUint32(16, 16, true); // the size of this part
	view.setUint16(20, 1, true); // 1 means plain (PCM) numbers
	view.setUint16(22, 1, true); // one channel (mono)
	view.setUint32(24, rate, true);
	view.setUint32(28, rate * 2, true); // bytes each second
	view.setUint16(32, 2, true); // bytes for each step
	view.setUint16(34, 16, true); // bits for each step
	text(36, 'data');
	view.setUint32(40, samples.length * 2, true);
	for (let i = 0; i < samples.length; i++) {
		const clipped = Math.max(-1, Math.min(1, samples[i]));
		view.setInt16(44 + i * 2, Math.round(clipped * 32767), true);
	}
	return buffer;
}

// A file name made only of safe letters: "My laser!" becomes "My laser.wav"
export function wavFileName(title: string): string {
	const clean = title
		.replace(/[^\p{L}\p{N} ._-]/gu, '')
		.trim()
		.slice(0, 40);
	return `${clean || 'sound'}.wav`;
}

// Gives the browser a file to save to the member's computer
function saveFile(blob: Blob, fileName: string): void {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = fileName;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Gives the browser a WAV file to save to the member's computer
export function downloadWav(samples: Float32Array, title: string, rate = SAMPLE_RATE): void {
	saveFile(new Blob([toWav(samples, rate)], { type: 'audio/wav' }), wavFileName(title));
}

// Gives the browser a MIDI file to save to the member's computer
export function downloadMidi(bytes: Uint8Array, title: string): void {
	saveFile(
		new Blob([new Uint8Array(bytes)], { type: 'audio/midi' }),
		wavFileName(title).replace(/\.wav$/, '.mid')
	);
}

// ---- playing ----

let context: AudioContext | undefined;
let limiter: DynamicsCompressorNode | undefined;

// The browser's sound machine. It is made the first time it is needed, which is after a click,
// because browsers do not allow sound before the person has pressed something.
function getContext(): AudioContext | undefined {
	if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return undefined;
	if (!context) {
		context = new AudioContext();
		// A "limiter": whatever happens, nothing gets louder than a safe level
		limiter = context.createDynamicsCompressor();
		limiter.threshold.value = -6;
		limiter.knee.value = 0;
		limiter.ratio.value = 20;
		limiter.attack.value = 0.003;
		limiter.release.value = 0.1;
		limiter.connect(context.destination);
	}
	return context;
}

// How much louder or quieter than the plain sound to play, from the member's sound volume (0 to
// 100). The club's usual volume, 60, plays the sound as it was made. 100 is half as loud again.
export const playbackGain = (volumePercent: number): number =>
	Math.min(1.5, Math.max(0, volumePercent) / 60);

export type Playing = {
	// Stops the sound now
	stop: () => void;
	// Answers when the sound has ended or was stopped
	ended: Promise<void>;
};

// Plays a sample list. `gain` is how loud (1 is as made) and `rate` is the speed: 2 plays twice as
// fast (so it lasts half as long and sounds higher, like a tape played too fast). Returns undefined
// if this browser can't play sound.
export function playSamples(
	samples: Float32Array,
	options: { gain?: number; rate?: number } = {}
): Playing | undefined {
	const audio = getContext();
	if (!audio || !limiter || samples.length === 0) return undefined;
	if (audio.state === 'suspended') void audio.resume();

	const buffer = audio.createBuffer(1, samples.length, SAMPLE_RATE);
	buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
	const source = audio.createBufferSource();
	source.buffer = buffer;
	source.playbackRate.value = options.rate ?? 1;
	const gain = audio.createGain();
	gain.gain.value = options.gain ?? 1;
	source.connect(gain);
	gain.connect(limiter);

	const ended = new Promise<void>((done) => {
		source.onended = () => {
			source.disconnect();
			gain.disconnect();
			done();
		};
	});
	source.start();
	return {
		stop: () => {
			try {
				source.stop();
			} catch {
				// It had already ended
			}
		},
		ended
	};
}
