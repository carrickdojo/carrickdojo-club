// The sound engine parts that the beat maker (and later the song studio) share, built on Tone.js:
// the chain of effects every sound goes through, how loud each row is, the options for loading a
// drum kit and an instrument, and playing the drums and notes of one column of a grid. They hold no
// state of their own: the tool that uses them keeps the beat and the knobs and passes them in.
// Tone.js is only imported as a type here; the tool loads it (`await import('tone')`) when it is
// first needed, so the page stays light.
import type * as ToneModule from 'tone';
import {
	DRUMS,
	INSTRUMENTS,
	instrumentUrl,
	scaleNotes,
	type Effects,
	type Pattern,
	type ScaleId,
	type Track
} from '#lib/beat.ts';
import { kitOf, SYNTH_DRUMS } from '#lib/drum-kits.ts';
import { drumForPitch, noteName, type Lane, type SongNote } from '#lib/song.ts';

// The effects and the volume, as one chain that every sound goes through: input, Muffle (a
// low-pass filter), Crunch (distortion), Echo, Reverb, one volume control and a limiter, so the
// beat is never louder than allowed, however many drums hit at once. It is made in whatever audio
// context Tone is using: the live one, or the offline one when a beat is downloaded.
export type Chain = {
	input: ToneModule.Gain;
	filter: ToneModule.Filter;
	crunch: ToneModule.Distortion;
	echo: ToneModule.FeedbackDelay;
	reverb: ToneModule.Freeverb;
	gain: ToneModule.Gain;
	limiter: ToneModule.Limiter;
};

export function buildChain(tone: typeof ToneModule): Chain {
	const input = new tone.Gain(1);
	const filter = new tone.Filter(20000, 'lowpass');
	const crunch = new tone.Distortion({ distortion: 0.7, wet: 0 });
	const echo = new tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.4, wet: 0 });
	const reverb = new tone.Freeverb({ roomSize: 0.85, dampening: 3000, wet: 0 });
	const gain = new tone.Gain(1);
	const limiter = new tone.Limiter(-3);
	input.chain(filter, crunch, echo, reverb, gain, limiter, tone.getDestination());
	return { input, filter, crunch, echo, reverb, gain, limiter };
}

// Sets the knobs on a chain, as the numbers Tone.js wants. Muffle closes a low-pass filter from
// fully open (20 000 Hz) down to 300 Hz; the others are how much of the effect is mixed in. `volume`
// is the whole chain's volume (the site volume times the beat's Volume knob), from 0 to 1.
export function tuneChain(chain: Chain, fx: Effects, volume: number): void {
	chain.filter.frequency.rampTo(20000 * Math.pow(0.015, fx.filter / 100), 0.05);
	chain.crunch.wet.value = fx.crunch / 100;
	chain.echo.wet.value = (fx.echo / 100) * 0.6;
	chain.reverb.wet.value = (fx.reverb / 100) * 0.7;
	chain.gain.gain.value = volume;
}

// Sets how loud one row is: 100 is full volume, 0 is silent, and in between it is in decibels
export function setLevel(node: { volume: { value: number } }, level = 100): void {
	// 0 is pushed down to -100 decibels, which cannot be heard
	node.volume.value = level === 0 ? -100 : 20 * Math.log10(level / 100);
}

// Sets how loud each drum and each track is, from the row volumes (`levels`: a drum ID, or
// `track-0`, `track-1` ... for the notes of a track)
export function applyLevels(
	drums: ToneModule.Players,
	list: (ToneModule.Sampler | undefined)[],
	levels: Record<string, number>
): void {
	for (const drum of DRUMS) setLevel(drums.player(drum.id), levels[drum.id]);
	list.forEach((sampler, index) => {
		if (sampler) setLevel(sampler, levels[`track-${index}`]);
	});
}

// The options for `new tone.Players(...)` that load every drum (add `onload` and `onerror` if needed)
export const drumOptions = (): { urls: Record<string, string>; baseUrl: string } => ({
	urls: Object.fromEntries(DRUMS.map((drum) => [drum.id, `${drum.id}.wav`])),
	baseUrl: instrumentUrl('drums')
});

// The instrument with this ID (the first one if there is no such instrument)
export const instrumentOf = (id: string) =>
	INSTRUMENTS.find((item) => item.id === id) ?? INSTRUMENTS[0];

// The options for `new tone.Sampler(...)` that load the notes of one instrument
export function samplerOptions(instrumentId: string): {
	urls: Record<string, string>;
	baseUrl: string;
	release: number;
} {
	const chosen = instrumentOf(instrumentId);
	return {
		urls: Object.fromEntries(
			Object.entries(chosen.notes).map(([note, file]) => [note, `${file}.wav`])
		),
		baseUrl: instrumentUrl(chosen.folder),
		release: 0.5
	};
}

// Makes the sampler for an instrument and connects it to `destination`. The rock guitar goes through
// Tone's Distortion (and a low-pass filter, like a guitar speaker) on the way. Disposing the
// sampler lets go of those too.
export function makeSampler(
	tone: typeof ToneModule,
	instrumentId: string,
	destination: ToneModule.InputNode,
	handlers: { onload?: () => void; onerror?: (error: Error) => void } = {}
): ToneModule.Sampler {
	const sampler = new tone.Sampler({ ...samplerOptions(instrumentId), ...handlers });
	if (!instrumentOf(instrumentId).crunch) return sampler.connect(destination);
	const distortion = new tone.Distortion(0.6);
	const speaker = new tone.Filter(4500, 'lowpass');
	sampler.chain(distortion, speaker, destination);
	const dispose = sampler.dispose.bind(sampler);
	sampler.dispose = () => {
		distortion.dispose();
		speaker.dispose();
		return dispose();
	};
	return sampler;
}

// The drums and the instrument samplers of a beat
export type Rig = { players: ToneModule.Players; samplers: (ToneModule.Sampler | undefined)[] };

// Plays everything that is switched on in one column of a pattern, at `time`. `audible` says if a
// row (a drum ID, or `track-0` ...) may sound (mute and solo). The live beat and the download both
// use it, so they sound the same.
export function triggerColumn(
	rig: Rig,
	grid: Pattern,
	column: number,
	time: number,
	beat: { tracks: Track[]; scale: ScaleId; audible: (row: string) => boolean }
): void {
	const hit = (id: string): boolean => grid.drums[id]?.[column] === '1' && beat.audible(id);
	// A closed hi-hat cuts off an open one, as on a real kit
	if (hit('hihat-closed')) rig.players.player('hihat-open').stop(time);
	for (const drum of DRUMS) if (hit(drum.id)) rig.players.player(drum.id).start(time);
	beat.tracks.forEach((item, trackIndex) => {
		const sampler = rig.samplers[trackIndex];
		const rows = grid.notes[trackIndex];
		if (!sampler?.loaded || !rows || !beat.audible(`track-${trackIndex}`)) return;
		const names = scaleNotes(instrumentOf(item.instrument).octave, beat.scale);
		rows.forEach((row, index) => {
			if (row[column] === '1') sampler.triggerAttackRelease(names[index], '16n', time);
		});
	});
}

// ---- Song Maker ----
// What one drum of a rack can do: start (at a time, or now), stop and have its own volume
export type DrumPlayer = {
	start: (time?: number) => unknown;
	stop: (time?: number) => unknown;
	volume: { value: number };
};

// The drums of one drums track: every drum sound file, and the five synthesised drums of the
// electronic kit. While `electronic` is on, those five drums play from the synthesisers (made in the
// browser, so no files) and the rest still play from their files. Each drum has its own volume, and
// the rack has one volume for the whole track.
export class DrumRack {
	electronic = false;
	private readonly players: ToneModule.Players;
	private readonly out: ToneModule.Volume;
	private readonly synths: Record<string, DrumPlayer> = {};
	private readonly nodes: { dispose: () => unknown }[] = [];
	private readonly drumVolumes: Record<string, ToneModule.Volume> = {};

	constructor(
		tone: typeof ToneModule,
		callbacks: { onload?: () => void; onerror?: (error: Error) => void } = {}
	) {
		this.out = new tone.Volume(0);
		this.players = new tone.Players({ ...drumOptions(), ...callbacks }).connect(this.out);
		// Every synthesised drum goes through its own volume, then the rack's
		const through = (id: string, gain: number): ToneModule.Volume => {
			const volume = new tone.Volume(gain).connect(this.out);
			this.drumVolumes[id] = volume;
			this.nodes.push(volume);
			return volume;
		};
		const own = <T extends { dispose: () => unknown }>(node: T): T => {
			this.nodes.push(node);
			return node;
		};
		const kick = own(
			new tone.MembraneSynth({
				pitchDecay: 0.05,
				octaves: 6,
				envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 }
			}).connect(through('kick', -4))
		);
		const snareTone = own(
			new tone.MembraneSynth({
				pitchDecay: 0.01,
				octaves: 2,
				envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 }
			}).connect(through('snare', -9))
		);
		const snareNoise = own(
			new tone.NoiseSynth({
				noise: { type: 'white' },
				envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 }
			}).connect(this.drumVolumes.snare)
		);
		const hat = (decay: number, id: string): ToneModule.MetalSynth => {
			const synth = own(
				new tone.MetalSynth({
					envelope: { attack: 0.001, decay, release: 0.02 },
					harmonicity: 5.1,
					modulationIndex: 32,
					resonance: 5000,
					octaves: 1.5
				}).connect(through(id, 0))
			);
			synth.volume.value = -16;
			return synth;
		};
		const closed = hat(0.05, 'hihat-closed');
		const open = hat(0.3, 'hihat-open');
		const clapFilter = own(new tone.Filter(1600, 'bandpass').connect(through('clap', 2)));
		const clap = own(
			new tone.NoiseSynth({
				noise: { type: 'pink' },
				envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.03 }
			}).connect(clapFilter)
		);
		const wait = (time: number | undefined, extra: number): number => (time ?? tone.now()) + extra;
		this.synths.kick = {
			start: (time) => kick.triggerAttackRelease('C1', 0.3, time, 1),
			stop: () => undefined,
			volume: this.drumVolumes.kick.volume
		};
		this.synths.snare = {
			start: (time) => {
				snareTone.triggerAttackRelease('E2', 0.08, time, 0.8);
				snareNoise.triggerAttackRelease(0.16, time, 0.9);
			},
			stop: () => undefined,
			volume: this.drumVolumes.snare.volume
		};
		this.synths['hihat-closed'] = {
			start: (time) => closed.triggerAttackRelease(400, 0.05, time, 0.7),
			stop: () => undefined,
			volume: this.drumVolumes['hihat-closed'].volume
		};
		this.synths['hihat-open'] = {
			start: (time) => open.triggerAttackRelease(400, 0.3, time, 0.7),
			// A closed hi-hat cuts an open one off
			stop: (time) => open.triggerRelease(time),
			volume: this.drumVolumes['hihat-open'].volume
		};
		this.synths.clap = {
			start: (time) => {
				for (const gap of [0, 0.012, 0.026]) clap.triggerAttackRelease(0.05, wait(time, gap), 0.9);
			},
			stop: () => undefined,
			volume: this.drumVolumes.clap.volume
		};
	}

	// The volume of the whole rack (the track's volume)
	get volume(): { value: number } {
		return this.out.volume;
	}
	connect(node: ToneModule.InputNode): this {
		this.out.connect(node);
		return this;
	}
	// One drum, from its file or (in the electronic kit) from its synthesiser
	player(id: string): DrumPlayer {
		if (this.electronic && SYNTH_DRUMS.includes(id)) return this.synths[id];
		return this.players.player(id);
	}
	// Sets how loud each drum is (0 to 100; a drum that is not in `levels` is at full volume)
	setDrumLevels(levels: Record<string, number> = {}): void {
		for (const drum of DRUMS) {
			setLevel(this.players.player(drum.id), levels[drum.id]);
			const synth = this.drumVolumes[drum.id];
			if (synth) setLevel(synth, levels[drum.id]);
		}
	}
	dispose(): void {
		this.players.dispose();
		for (const node of this.nodes) node.dispose();
		this.out.dispose();
	}
}

// The sounds of a song, by lane number: a drums lane has its own set of drums (so it has its own
// volume), an instrument lane has its own sampler. The other kind is undefined.
export type SongRig = {
	drums: (DrumRack | undefined)[];
	samplers: (ToneModule.Sampler | undefined)[];
};

// Sets how loud each lane is from its level (0 to 100), and gives each drums lane its kit and the
// volume of each of its drums
export function applyLaneLevels(rig: SongRig, lanes: Lane[]): void {
	lanes.forEach((lane, index) => {
		const rack = rig.drums[index];
		if (rack) {
			rack.electronic = kitOf(lane.kit).electronic === true;
			rack.setDrumLevels(lane.drumLevels);
		}
		const node = rack ?? rig.samplers[index];
		if (node) setLevel(node, lane.level);
	});
}

// How long a guitar waits between one string of a strum and the next
const STRUM_SECONDS = 0.012;

// Plays everything that starts in one step of the song, at `time`. `notesAt` gives the notes that
// start now in each lane, `audible` says if a lane may sound (mute and solo) and `stepSeconds` is
// how long one step lasts, so a note lasts as long as its length says.
export function triggerSongStep(
	rig: SongRig,
	lanes: Lane[],
	time: number,
	options: {
		stepSeconds: number;
		audible: (lane: number) => boolean;
		// Says if one drum of a drums lane may sound (a drum can be muted on its own)
		drumAudible?: (lane: number, drum: string) => boolean;
		notesAt: (lane: number) => SongNote[];
	}
): void {
	lanes.forEach((lane, index) => {
		if (!options.audible(index)) return;
		const notes = options.notesAt(index);
		if (lane.kind === 'drums') {
			const players = rig.drums[index];
			if (!players) return;
			const ids = notes
				.map((note) => drumForPitch(note.pitch))
				.filter((id) => id === undefined || options.drumAudible?.(index, id) !== false);
			// A closed hi-hat cuts off an open one, as on a real kit
			if (ids.includes('hihat-closed')) players.player('hihat-open').stop(time);
			for (const id of ids) if (id) players.player(id).start(time);
		} else {
			const sampler = rig.samplers[index];
			if (!sampler?.loaded) return;
			// Guitars strum: notes that start together are played low to high, a few
			// thousandths of a second apart
			const strum = instrumentOf(lane.instrument ?? '').strum && notes.length > 1;
			const ordered = strum ? [...notes].sort((a, b) => a.pitch - b.pitch) : notes;
			ordered.forEach((note, order) =>
				sampler.triggerAttackRelease(
					noteName(note.pitch),
					note.length * options.stepSeconds,
					time + (strum ? order * STRUM_SECONDS : 0),
					note.velocity / 127
				)
			);
		}
	});
}
