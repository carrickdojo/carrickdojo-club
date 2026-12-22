// Reading a WAV file that someone uploaded, without any library. A WAV file is a short heading that
// says how the sound is stored, followed by the numbers of the sound (see `toWav` in audio.ts, which
// writes one). This checks the heading, works out how long the sound is, and draws a small picture of
// it (`peaks`) for the gallery. Shared by the server (checking an upload) and the tests.

// How many bars the small picture of a sound has
export const PEAK_BARS = 48;

// A small picture of a sound: for each of `PEAK_BARS` slices of time, how loud it gets (0 to 100,
// where 100 is the loudest slice). Quiet sounds still show their shape.
export function peakBars(loudness: number[]): number[] {
	const biggest = Math.max(...loudness, 0.0001);
	return loudness.map((value) => Math.round((value / biggest) * 100));
}

export type WavInfo = { seconds: number; rate: number; peaks: number[] };

// Checks that the bytes are a WAV file the library can use: plain 16-bit sound (what the sound tools
// and nearly every recorder make), one or two channels. Returns how long it is and its small
// picture, or the words to show if it is not usable.
export function readWav(bytes: Uint8Array): WavInfo | { error: string } {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const word = (offset: number): string =>
		String.fromCharCode(
			view.getUint8(offset),
			view.getUint8(offset + 1),
			view.getUint8(offset + 2),
			view.getUint8(offset + 3)
		);
	if (bytes.length < 44 || word(0) !== 'RIFF' || word(8) !== 'WAVE')
		return { error: 'That is not a WAV file.' };

	let channels = 0;
	let rate = 0;
	let dataStart = 0;
	let dataLength = 0;
	// The file is a list of chunks, each with a 4-letter name and a size. We need "fmt " and "data".
	for (let at = 12; at + 8 <= bytes.length;) {
		const name = word(at);
		const size = view.getUint32(at + 4, true);
		if (name === 'fmt ' && at + 24 <= bytes.length) {
			const format = view.getUint16(at + 8, true);
			const bits = view.getUint16(at + 22, true);
			channels = view.getUint16(at + 10, true);
			rate = view.getUint32(at + 12, true);
			if (format !== 1 || bits !== 16)
				return {
					error: 'The WAV file must be plain 16-bit sound (PCM). Save it that way and try again.'
				};
		} else if (name === 'data') {
			dataStart = at + 8;
			dataLength = Math.min(size, bytes.length - dataStart);
			break;
		}
		// Chunks are padded to an even number of bytes
		at += 8 + size + (size % 2);
	}
	if (channels < 1 || channels > 2) return { error: 'The WAV file must be mono or stereo.' };
	if (rate < 8000 || rate > 48000)
		return { error: 'The WAV file must be between 8,000 and 48,000 steps a second.' };
	const frameBytes = 2 * channels;
	const frames = Math.floor(dataLength / frameBytes);
	if (frames < 1) return { error: 'The WAV file has no sound in it.' };

	// How loud each slice of time gets: the biggest number in it, over all channels
	const loudness = new Array<number>(PEAK_BARS).fill(0);
	for (let frame = 0; frame < frames; frame++) {
		const slice = Math.min(PEAK_BARS - 1, Math.floor((frame / frames) * PEAK_BARS));
		for (let channel = 0; channel < channels; channel++) {
			const value = Math.abs(view.getInt16(dataStart + frame * frameBytes + channel * 2, true));
			if (value > loudness[slice]) loudness[slice] = value;
		}
	}
	return { seconds: frames / rate, rate, peaks: peakBars(loudness) };
}

// The same small picture for a sound that is already numbers in the browser (a sound made from a
// recipe): how loud each slice of time gets, from 0 to 100.
export function samplePeaks(samples: Float32Array): number[] {
	const loudness = new Array<number>(PEAK_BARS).fill(0);
	for (let i = 0; i < samples.length; i++) {
		const slice = Math.min(PEAK_BARS - 1, Math.floor((i / samples.length) * PEAK_BARS));
		const value = Math.abs(samples[i]);
		if (value > loudness[slice]) loudness[slice] = value;
	}
	return peakBars(loudness);
}
