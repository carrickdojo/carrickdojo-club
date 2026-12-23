<script lang="ts">
	// The beat maker: a grid of squares. Each row is a drum (or one note of an instrument) and each
	// column is a step of the beat, 16 in all. Click a square to switch it on, press Play and the beat
	// loops. The owner of a beat project can save it; anyone it is shared with can play and change it
	// but not save.
	//
	// How it works: `rows` holds the grid as text ("1" is a hit, "0" is a rest). Play starts the
	// Tone.js "Transport", a clock that calls `playStep` for every step, a sixteenth of a beat apart.
	// `playStep` looks at the grid and plays the drum and note samples that are switched on in that
	// column. Tone.js is big, so it is only loaded when this page is opened (see `loadEngine`).
	// The samples are WAV files in the sounds bucket (src/content/instruments.json).
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type * as ToneModule from 'tone';
	import DrumGlyph from '#lib/components/DrumGlyph.svelte';
	import InstrumentGlyph from '#lib/components/InstrumentGlyph.svelte';
	import { createHistory } from '#lib/history.svelte.ts';
	import { knobTips } from '#lib/knob-tips.svelte.ts';
	import OwnMenu from '#lib/components/OwnMenu.svelte';
	import type { MenuEntry } from '#lib/menu.ts';
	import { ownMenu } from '#lib/own-menu.svelte.ts';
	import BeatScope from '#lib/components/BeatScope.svelte';
	import Knob from '#lib/components/Knob.svelte';
	import KnobTipsToggle from '#lib/components/KnobTipsToggle.svelte';
	import LevelMeters from '#lib/components/LevelMeters.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import { ToggleGroup, ToggleGroupItem } from '#lib/components/ui/toggle-group/index.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { downloadMidi, downloadWav, playbackGain } from '#lib/audio.ts';
	import {
		applyLevels,
		buildChain,
		drumOptions,
		instrumentOf,
		makeSampler,
		triggerColumn,
		tuneChain
	} from '#lib/beat-engine.ts';
	import { beatToMidi } from '#lib/midi.ts';
	import {
		DRUMS,
		EFFECTS,
		EFFECT_PRESETS,
		INSTRUMENT_CREDIT,
		INSTRUMENTS,
		MAX_PATTERNS,
		MAX_SONG,
		MAX_TRACKS,
		NOTE_ROWS,
		SCALES,
		STEPS,
		SWING_MAX,
		TEMPO_MAX,
		TEMPO_MIN,
		blankNotes,
		blankPattern,
		blankTrack,
		scaleNotes,
		type BeatProject,
		type Effects,
		type Pattern,
		type ScaleId,
		type Track
	} from '#lib/beat.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';

	// `standalone` is for a page that is not a saved project (the challenges): no Save button.
	let {
		initial,
		readonly,
		standalone = false,
		title = 'beat'
	}: {
		initial: BeatProject;
		readonly: boolean;
		standalone?: boolean;
		// The name of the saved project, used for the file name when the beat is downloaded
		title?: string;
	} = $props();

	// A copy that shares nothing with the original, so changing one never changes the other
	const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

	// The beat now, and the saved one (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let tempo = $state(initial.tempo);
	// svelte-ignore state_referenced_locally
	let swing = $state(initial.swing);
	// svelte-ignore state_referenced_locally
	let scale = $state<ScaleId>(initial.scale);
	// The instruments with notes (up to MAX_TRACKS), and the one being edited now
	// svelte-ignore state_referenced_locally
	let tracks = $state<Track[]>(copy(initial.tracks));
	let activeTrack = $state(0);
	// The grids (up to MAX_PATTERNS, called A, B, C and D), and the one being edited now
	// svelte-ignore state_referenced_locally
	let patterns = $state<Pattern[]>(copy(initial.patterns));
	let activePattern = $state(0);
	// The order the patterns play in (by number), and how loud each row is (0 to 100, left out = 100)
	// svelte-ignore state_referenced_locally
	let song = $state<number[]>([...initial.song]);
	// svelte-ignore state_referenced_locally
	let levels = $state<Record<string, number>>({ ...initial.levels });
	// svelte-ignore state_referenced_locally
	let fx = $state<Effects>({ ...initial.effects });
	// With a song, Play goes through the song. Turn this on to loop only the pattern being edited.
	let loopOne = $state(false);
	// Mute and solo are for listening only, so they are not saved. Each track's notes share one switch.
	let muted = $state<Record<string, boolean>>({});
	let soloed = $state<Record<string, boolean>>({});
	const anySolo = $derived(Object.values(soloed).some(Boolean));
	const audible = (row: string): boolean => !muted[row] && (!anySolo || Boolean(soloed[row]));

	const beat = $derived<BeatProject>({
		tempo,
		swing,
		scale,
		tracks,
		patterns,
		song,
		levels,
		effects: fx
	});
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));
	let serialized = $derived(JSON.stringify(beat));
	let dirty = $derived(!readonly && !standalone && serialized !== saved);

	// The pattern and track being edited: the drums, the track's instrument and its 8 note rows
	const LETTERS = ['A', 'B', 'C', 'D'];
	const pattern = $derived(patterns[activePattern] ?? patterns[0]);
	const drumRows = $derived(pattern.drums);
	const track = $derived(tracks[activeTrack] ?? tracks[0]);
	const trackNotes = $derived(pattern.notes[activeTrack] ?? pattern.notes[0]);
	const instrument = $derived(instrumentOf(track.instrument));
	const noteNames = $derived(scaleNotes(instrument.octave, scale));

	// ---- changing the grid ----
	// Switches one square on or off. `kind` says if it is a drum (key: its ID) or a note of the
	// track being edited (key: the row, 0 to 7). A note you switch on is played, if `hear` is set.
	function put(row: string, column: number, value: boolean): string {
		return `${row.slice(0, column)}${value ? '1' : '0'}${row.slice(column + 1)}`;
	}
	function setPad(
		kind: 'drum' | 'note',
		key: string | number,
		column: number,
		value: boolean,
		hear: boolean
	): void {
		if (readonly) return;
		if (kind === 'drum') {
			const id = String(key);
			drumRows[id] = put(drumRows[id], column, value);
		} else {
			const index = Number(key);
			trackNotes[index] = put(trackNotes[index], column, value);
			if (value && hear) void preview(index);
		}
	}
	// Painting: press on a square and drag over others to switch them the same way
	let paint = $state<boolean>();
	function padDown(
		event: PointerEvent,
		kind: 'drum' | 'note',
		key: string | number,
		column: number,
		on: boolean
	): void {
		if (event.button !== 0) return;
		paint = !on;
		setPad(kind, key, column, !on, true);
	}
	function padEnter(
		event: PointerEvent,
		kind: 'drum' | 'note',
		key: string | number,
		column: number,
		on: boolean
	): void {
		if (paint === undefined || event.buttons !== 1 || on === paint) return;
		setPad(kind, key, column, paint, false);
	}
	// Empties the pattern being edited
	function clearAll(): void {
		if (readonly) return;
		const empty = blankPattern(tracks.length);
		pattern.drums = empty.drums;
		pattern.notes = empty.notes;
	}

	// The menu for everywhere that has no menu of its own: the browser's menu never shows in the tool
	function toolMenu(): MenuEntry[] {
		return [
			{
				label: playing ? 'Stop' : 'Play',
				icon: playing ? 'square' : 'play',
				key: 'Space',
				action: () => (playing ? stop() : void play())
			},
			'separator',
			{ label: 'Undo', icon: 'undo-2', key: 'Ctrl+Z', action: undo, off: history.undoCount === 0 },
			{ label: 'Redo', icon: 'redo-2', key: 'Ctrl+Y', action: redo, off: history.redoCount === 0 },
			'separator',
			{ label: 'Clear this pattern', icon: 'x', danger: true, action: clearAll, off: readonly },
			'separator',
			{
				label: knobTips.on ? 'Turn the tips off' : 'Turn the tips on',
				action: () => knobTips.set(!knobTips.on)
			}
		];
	}

	// Which drum rows show: the three main ones, and any other drum that has hits
	const CORE_DRUMS = ['kick', 'snare', 'hihat-closed'];
	let showAllDrums = $state(false);
	const visibleDrums = $derived(
		DRUMS.filter(
			(drum) =>
				showAllDrums || CORE_DRUMS.includes(drum.id) || (drumRows[drum.id] ?? '').includes('1')
		)
	);
	const hiddenDrums = $derived(DRUMS.length - visibleDrums.length);

	// ---- tracks ----
	function addTrack(): void {
		if (readonly || tracks.length >= MAX_TRACKS) return;
		const unused = INSTRUMENTS.find((item) => !tracks.some((one) => one.instrument === item.id));
		tracks.push(blankTrack((unused ?? INSTRUMENTS[0]).id));
		for (const grid of patterns) grid.notes.push(blankNotes());
		activeTrack = tracks.length - 1;
	}
	function removeTrack(index: number): void {
		if (readonly || tracks.length <= 1) return;
		tracks.splice(index, 1);
		for (const grid of patterns) grid.notes.splice(index, 1);
		dropTrackNodes(index);
		// Row volumes are kept by track number, so the ones after the removed track move up one place
		const shifted: Record<string, number> = {};
		for (const [key, level] of Object.entries(levels)) {
			const number = key.startsWith('track-') ? Number(key.slice(6)) : -1;
			if (number === index) continue;
			shifted[number > index ? `track-${number - 1}` : key] = level;
		}
		levels = shifted;
		// Mute and solo are kept by track number too, so they start again
		for (const key of Object.keys(muted)) if (key.startsWith('track-')) delete muted[key];
		for (const key of Object.keys(soloed)) if (key.startsWith('track-')) delete soloed[key];
		activeTrack = Math.min(activeTrack, tracks.length - 1);
	}

	// ---- patterns and the song ----
	// A new pattern is empty, or (`withCopy`) starts as a copy of the one being edited
	function addPattern(withCopy: boolean): void {
		if (readonly || patterns.length >= MAX_PATTERNS) return;
		patterns.push(withCopy ? copy(pattern) : blankPattern(tracks.length));
		activePattern = patterns.length - 1;
	}
	function removePattern(index: number): void {
		if (readonly || patterns.length <= 1) return;
		patterns.splice(index, 1);
		// The song forgets the removed pattern, and the ones after it move up one place
		song = song.filter((item) => item !== index).map((item) => (item > index ? item - 1 : item));
		activePattern = Math.min(activePattern, patterns.length - 1);
	}
	// A song slot shows a letter; pressing it moves on to the next pattern
	function nextInSong(slot: number): void {
		if (readonly) return;
		song[slot] = (song[slot] + 1) % patterns.length;
	}
	function addToSong(): void {
		if (readonly || song.length >= MAX_SONG) return;
		song.push(activePattern);
	}
	function removeFromSong(): void {
		if (readonly) return;
		song.pop();
	}
	// With a song, Play goes through it, unless "loop this pattern" is on
	const songPlays = $derived(song.length > 0 && !loopOne);
	// The pattern that is sounding now (for the highlights), and the song slot it came from
	let playingPattern = $state(-1);
	let playingSlot = $state(-1);

	// ---- presets ----
	function usePreset(id: string): void {
		const chosen = EFFECT_PRESETS.find((item) => item.id === id);
		if (readonly || !chosen) return;
		Object.assign(fx, chosen.effects);
		void audition();
	}

	// ---- the sound engine (Tone.js), loaded when first needed ----
	type Engine = {
		tone: typeof ToneModule;
		// Everything is played through: input, filter, crunch, echo, reverb, volume, limiter
		input: ToneModule.Gain;
		filter: ToneModule.Filter;
		crunch: ToneModule.Distortion;
		echo: ToneModule.FeedbackDelay;
		reverb: ToneModule.Freeverb;
		gain: ToneModule.Gain;
		limiter: ToneModule.Limiter;
		players: ToneModule.Players;
		// How loud the drums and the whole mix are (for the level meters)
		drumMeter: ToneModule.Meter;
		masterMeter: ToneModule.Meter;
		// For the pictures of the sound (BeatScope)
		wave: ToneModule.Analyser;
		bars: ToneModule.Analyser;
	};
	let engine: Engine | undefined;
	// One sampler for each track, and the instrument each one was loaded for
	let samplers: (ToneModule.Sampler | undefined)[] = [];
	let samplerFor: string[] = [];
	// A level meter for each track's sampler
	let meters: (ToneModule.Meter | undefined)[] = [];
	// Lets go of a track's sampler and meter (the track was removed)
	function dropTrackNodes(index: number): void {
		samplers.splice(index, 1)[0]?.dispose();
		meters.splice(index, 1)[0]?.dispose();
		samplerFor.splice(index, 1);
	}
	let loading = $state(false);
	let loadError = $state('');

	// Waits for one set of samples to arrive, or says plainly that they did not
	function waitFor(
		start: (done: () => void, failed: (error: Error) => void) => void
	): Promise<void> {
		return new Promise((done, failed) => start(() => done(), failed));
	}

	// Loads Tone.js and the drums (once), then the chosen instrument's notes (again if it changes).
	// Returns false if something could not be loaded.
	async function loadEngine(): Promise<boolean> {
		loading = true;
		loadError = '';
		try {
			if (!engine) {
				const tone = await import('tone');
				const chain = buildChain(tone);
				const { input, limiter } = chain;
				const wave = new tone.Analyser('waveform', 128);
				const bars = new tone.Analyser('fft', 32);
				limiter.connect(wave);
				limiter.connect(bars);
				let players!: ToneModule.Players;
				await waitFor((done, failed) => {
					players = new tone.Players({
						...drumOptions(),
						onload: done,
						onerror: failed
					}).connect(input);
				});
				const drumMeter = new tone.Meter({ smoothing: 0.8 });
				players.connect(drumMeter);
				const masterMeter = new tone.Meter({ smoothing: 0.8 });
				limiter.connect(masterMeter);
				engine = {
					tone,
					...chain,
					players,
					drumMeter,
					masterMeter,
					wave,
					bars
				};
				applyEffects();
			}
			// Loads the notes of each track's instrument (again if the instrument was changed)
			const { tone, input } = engine;
			await Promise.all(
				tracks.map((item, index) => {
					if (samplerFor[index] === item.instrument && samplers[index]) return Promise.resolve();
					samplers[index]?.dispose();
					meters[index]?.dispose();
					samplers[index] = undefined;
					meters[index] = undefined;
					samplerFor[index] = '';
					return waitFor((done, failed) => {
						samplers[index] = makeSampler(tone, item.instrument, input, {
							onload: done,
							onerror: failed
						});
						const meter = new tone.Meter({ smoothing: 0.8 });
						samplers[index]?.connect(meter);
						meters[index] = meter;
					}).then(() => {
						samplerFor[index] = item.instrument;
					});
				})
			);
			// The row volumes apply to the samplers that have just arrived too
			applyEffects();
			return true;
		} catch {
			loadError =
				'Could not load the drum and instrument sounds. Check your internet and press Play to try again.';
			return false;
		} finally {
			loading = false;
		}
	}

	// The latest numbers for the pictures of the sound
	function latest(analyser: ToneModule.Analyser | undefined): Float32Array | undefined {
		const values = analyser?.getValue();
		return values instanceof Float32Array ? values : undefined;
	}

	// ---- playing ----
	let playing = $state(false);
	// The column that is playing now, for the highlight (-1 when stopped)
	let current = $state(-1);
	// The playing column, but only while the pattern being edited is the one sounding
	const here = $derived(current >= 0 && playingPattern === activePattern ? current : -1);
	let step = 0;

	// What the shared engine needs to know to play a column: the tracks, the scale, and which rows may
	// sound (mute and solo)
	const beatNow = () => ({ tracks, scale, audible });

	// Called by the clock for every step. `time` is exactly when the step must sound.
	function playStep(time: number): void {
		if (!engine) return;
		const column = step % STEPS;
		// With a song, each bar (16 steps) is the next pattern of the song; without one the pattern
		// being edited loops, so switching pattern while it plays changes what you hear at once
		const slot = songPlays ? Math.floor(step / STEPS) % song.length : -1;
		const patternIndex = slot >= 0 ? song[slot] : activePattern;
		const grid = patterns[patternIndex] ?? patterns[0];
		step += 1;
		triggerColumn({ players: engine.players, samplers }, grid, column, time, beatNow());
		// The picture is drawn when the sound is heard, not when it is scheduled
		engine.tone.getDraw().schedule(() => {
			current = column;
			playingPattern = patternIndex;
			playingSlot = slot;
		}, time);
	}

	// ---- downloading the beat as a WAV file ----
	// The beat is played into a recording instead of the speakers (Tone's "Offline" rendering), which
	// is much faster than real time, then saved as a mono WAV file on the member's own computer.
	// Nothing is sent to the site. It records the song once, or the pattern being edited twice, with
	// the knobs, the row volumes and mute and solo as they are now. The site volume is left out, so
	// the file is the same whatever the member's comfort settings are.
	const EXPORT_MAX_SECONDS = 90;
	let exporting = $state(false);
	async function exportWav(): Promise<void> {
		if (exporting || loading) return;
		// The live beat stops first: while the recording is made Tone uses a separate audio context
		stop();
		exporting = true;
		loadError = '';
		try {
			const tone = engine?.tone ?? (await import('tone'));
			const order = songPlays ? [...song] : [activePattern, activePattern];
			const totalSteps = order.length * STEPS;
			// A little extra at the end lets the echo and reverb fade away
			const seconds = Math.min(EXPORT_MAX_SECONDS, (totalSteps * 60) / tempo / 4 + 3);
			const recording = await tone.Offline(async ({ transport }) => {
				const chain = buildChain(tone);
				tuneChain(chain, fx, fx.volume / 100);
				const players = new tone.Players(drumOptions()).connect(chain.input);
				const list = tracks.map((item) => makeSampler(tone, item.instrument, chain.input));
				await tone.loaded();
				applyLevels(players, list, levels);
				transport.bpm.value = tempo;
				transport.swing = swing / 100;
				transport.swingSubdivision = '16n';
				let count = 0;
				transport.scheduleRepeat((time) => {
					if (count >= totalSteps) return;
					const grid = patterns[order[Math.floor(count / STEPS)]] ?? patterns[0];
					triggerColumn({ players, samplers: list }, grid, count % STEPS, time, beatNow());
					count += 1;
				}, '16n');
				transport.start(0);
			}, seconds);
			// Both ears are mixed into one, which keeps the file small
			const audio = recording.get();
			if (!audio) throw new Error('nothing was recorded');
			const left = audio.getChannelData(0);
			const right = audio.numberOfChannels > 1 ? audio.getChannelData(1) : left;
			const mono = new Float32Array(left.length);
			for (let index = 0; index < mono.length; index += 1)
				mono[index] = (left[index] + right[index]) / 2;
			downloadWav(mono, title, audio.sampleRate);
		} catch {
			loadError = 'Could not make the WAV file. Check your internet and try again.';
		} finally {
			exporting = false;
		}
	}

	// Saves the notes as a .mid file for other music software: the song if there is one, otherwise the
	// pattern being edited once. No sound is recorded, so it is quick.
	async function exportMidi(): Promise<void> {
		if (exporting) return;
		exporting = true;
		loadError = '';
		try {
			const bytes = await beatToMidi(getBeat(), songPlays ? [...song] : [activePattern], title);
			if (bytes) downloadMidi(bytes, title);
			else loadError = 'Switch on at least one square first, then download the MIDI file.';
		} catch {
			loadError = 'Could not make the MIDI file. Try again.';
		} finally {
			exporting = false;
		}
	}

	// After a knob is let go, a stopped beat plays for one bar (16 steps) and then stops, so the
	// change can be heard. A beat that is already playing just carries on with the new setting.
	let auditionTimer: ReturnType<typeof setTimeout> | undefined;
	async function audition(): Promise<void> {
		if (playing || loading) return;
		await play();
		if (playing) auditionTimer = setTimeout(stop, (240 / tempo) * 1000);
	}

	async function play(): Promise<void> {
		if (playing || loading || exporting) return;
		if (!(await loadEngine()) || !engine) return;
		const { tone } = engine;
		await tone.start();
		applyEffects();
		const transport = tone.getTransport();
		transport.cancel();
		transport.bpm.value = tempo;
		transport.swing = swing / 100;
		transport.swingSubdivision = '16n';
		step = 0;
		transport.scheduleRepeat(playStep, '16n');
		transport.start();
		playing = true;
	}

	function stop(): void {
		clearTimeout(auditionTimer);
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.stop();
		transport.cancel();
		playing = false;
		current = -1;
		playingPattern = -1;
		playingSlot = -1;
	}

	// Plays one note of the instrument, so you can hear a square as it is switched on
	async function preview(row: number): Promise<void> {
		if (exporting) return;
		if (!playing && !(await loadEngine())) return;
		const sampler = samplers[activeTrack];
		if (!engine || !sampler?.loaded) return;
		await engine.tone.start();
		applyEffects();
		sampler.triggerAttackRelease(noteNames[row], '8n');
	}

	// Puts the knobs and the row volumes on the live sound
	function applyEffects(): void {
		if (!engine) return;
		tuneChain(engine, fx, playbackGain(sound.settings.volume) * (fx.volume / 100));
		applyLevels(engine.players, samplers, levels);
	}

	// A row's volume slider moved. A row at full volume is left out of the saved beat.
	function setRowLevel(row: string, value: number): void {
		if (readonly) return;
		if (value >= 100) delete levels[row];
		else levels[row] = value;
	}

	// The latest level of each meter bar, from 0 to 1: the drums, each track, then the whole mix
	function meterLevels(): number[] {
		if (!engine) return [];
		const level = (meter: ToneModule.Meter | undefined): number => {
			const value = meter?.getValue();
			return Math.min(1, Math.max(0, ((typeof value === 'number' ? value : -100) + 50) / 50));
		};
		return [
			level(engine.drumMeter),
			...tracks.map((_, index) => level(meters[index])),
			level(engine.masterMeter)
		];
	}

	// Tempo and swing change the beat as it plays, and the knobs and the site volume follow at once
	$effect(() => {
		// Read every knob first. If this stopped before reading them (because the engine is not loaded
		// yet), Svelte would never learn that this depends on them, and they would not update live.
		const wanted = { tempo, swing };
		void [fx.volume, fx.reverb, fx.echo, fx.filter, fx.crunch, sound.settings.volume];
		void JSON.stringify(levels);
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.bpm.value = wanted.tempo;
		transport.swing = wanted.swing / 100;
		applyEffects();
	});
	// Another instrument (or a new track) is loaded as soon as it is picked, even while the beat plays
	$effect(() => {
		const wanted = tracks.map((item) => item.instrument);
		if (engine && !loading && wanted.some((id, index) => samplerFor[index] !== id))
			void loadEngine();
	});

	onMount(() => () => {
		// Leaving the page stops the beat and lets go of everything Tone.js was holding
		history.stop();
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.stop();
		transport.cancel();
		for (const sampler of samplers) sampler?.dispose();
		for (const meter of meters) meter?.dispose();
		engine.drumMeter.dispose();
		engine.masterMeter.dispose();
		engine.players.dispose();
		for (const node of [engine.input, engine.filter, engine.crunch, engine.echo, engine.reverb])
			node.dispose();
		engine.wave.dispose();
		engine.bars.dispose();
		engine.gain.dispose();
		engine.limiter.dispose();
		engine = undefined;
	});

	// Public, for the page around (the challenges): read the beat, or put one in
	export function getBeat(): BeatProject {
		return JSON.parse(serialized) as BeatProject;
	}
	// Puts a whole beat in place (undo, redo and setBeat use this)
	function applyBeat(next: BeatProject): void {
		tempo = next.tempo;
		swing = next.swing;
		scale = next.scale;
		tracks = copy(next.tracks);
		patterns = copy(next.patterns);
		song = [...next.song];
		levels = { ...next.levels };
		fx = { ...next.effects };
		activeTrack = Math.min(activeTrack, tracks.length - 1);
		activePattern = Math.min(activePattern, patterns.length - 1);
		// A track that is gone lets go of its sounds
		while (samplers.length > tracks.length) dropTrackNodes(samplers.length - 1);
	}
	export function setBeat(next: BeatProject): void {
		applyBeat(next);
		activeTrack = 0;
		activePattern = 0;
	}

	// ---- undo and redo ----
	// Shared with Song Maker (`history.svelte.ts`): a change is added to the history when you pause.
	const history = createHistory({
		state: () => serialized,
		apply: (text) => applyBeat(JSON.parse(text) as BeatProject),
		readonly: () => readonly
	});
	const { undo, redo } = history;

	// ---- saving ----
	let saver = $state<{ save: () => void }>();
	function keydown(event: KeyboardEvent): void {
		if (!(event.ctrlKey || event.metaKey)) return;
		const key = event.key.toLowerCase();
		if (key === 's') {
			event.preventDefault();
			if (!readonly && !standalone) saver?.save();
		} else if (key === 'z' || key === 'y') {
			// Ctrl+Z undoes; Ctrl+Shift+Z and Ctrl+Y redo
			event.preventDefault();
			if (key === 'y' || event.shiftKey) redo();
			else undo();
		}
	}
	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});

	// ---- moving around the grid with the arrow keys ----
	// Only one square is in the Tab order (the others are reached with the arrows), so Tab does not
	// have to go through all 272 squares.
	let focusRow = $state(0);
	let focusColumn = $state(0);
	const rowCount = $derived(visibleDrums.length + 8);
	let gridElement = $state<HTMLElement>();
	function arrow(event: KeyboardEvent): void {
		const moves: Record<string, [number, number]> = {
			ArrowUp: [-1, 0],
			ArrowDown: [1, 0],
			ArrowLeft: [0, -1],
			ArrowRight: [0, 1]
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		focusRow = Math.min(rowCount - 1, Math.max(0, focusRow + move[0]));
		focusColumn = Math.min(STEPS - 1, Math.max(0, focusColumn + move[1]));
		gridElement
			?.querySelector<HTMLElement>(`[data-row="${focusRow}"][data-column="${focusColumn}"]`)
			?.focus();
	}

	// ---- how it looks ----
	// A colour for each drum, from the theme's category colours (so it follows day, night and the
	// member's own theme). The note rows use the brand colour.
	const DRUM_COLOURS: Record<string, string> = {
		kick: 'var(--cat-me)',
		snare: 'var(--cat-make)',
		'hihat-closed': 'var(--cat-learn)',
		'hihat-open': 'var(--cat-club)',
		clap: 'var(--cat-sessions)',
		tambourine: 'var(--cat-mentor)',
		cowbell: 'var(--cat-yellow)',
		woodblock: 'var(--cat-me)',
		claves: 'var(--cat-make)'
	};
	const popMoves = $derived(motion.allowed('screens'));

	// Fills the grid with a random beat to start from: drums mostly on the beat, a few notes
	function surprise(): void {
		if (readonly) return;
		const chance: Record<string, number> = {
			kick: 0.25,
			snare: 0.15,
			'hihat-closed': 0.5,
			'hihat-open': 0.06,
			clap: 0.07,
			tambourine: 0.07,
			cowbell: 0.07,
			woodblock: 0.07,
			claves: 0.07
		};
		const row = (probability: number): string =>
			columns.map(() => (Math.random() < probability ? '1' : '0')).join('');
		for (const drum of DRUMS) drumRows[drum.id] = row(chance[drum.id] ?? 0.03);
		pattern.notes = tracks.map(() => Array.from({ length: NOTE_ROWS }, () => row(0.1)));
	}
	const hits = $derived(
		[...Object.values(drumRows), ...pattern.notes.flat()].reduce(
			(total, row) => total + row.split('1').length - 1,
			0
		)
	);

	const columns = Array.from({ length: STEPS }, (_, index) => index);
	// The note rows are coloured from high (top) to low (bottom), with the theme's colours
	const NOTE_COLOURS = [
		'var(--cat-mentor)',
		'var(--cat-sessions)',
		'var(--cat-yellow)',
		'var(--cat-make)',
		'var(--cat-club)',
		'var(--cat-learn)',
		'var(--cat-me)',
		'var(--cat-recent)'
	];
	// A little extra space before steps 5, 9 and 13, so the bars of four steps can be seen
	const barGap = (column: number): string => (column > 0 && column % 4 === 0 ? 'ml-2' : '');
	// The meter bars: the drums, then one for each track, then the whole mix
	const TRACK_COLOURS = [
		'var(--cat-make)',
		'var(--cat-learn)',
		'var(--cat-club)',
		'var(--cat-sessions)'
	];
	const meterColours = $derived([
		'var(--cat-me)',
		...tracks.map((_, index) => TRACK_COLOURS[index] ?? 'var(--primary)'),
		'var(--primary)'
	]);
	const EFFECT_COLOURS: Record<string, string> = {
		volume: 'var(--cat-yellow)',
		reverb: 'var(--cat-learn)',
		echo: 'var(--cat-club)',
		filter: 'var(--cat-sessions)',
		crunch: 'var(--cat-mentor)'
	};
</script>

<svelte:window
	onpointerup={() => (paint = undefined)}
	onpointercancel={() => (paint = undefined)}
	onkeydown={keydown}
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (dirty) event.preventDefault();
	}}
/>

{#snippet cell(
	row: number,
	column: number,
	on: boolean,
	label: string,
	colour: string,
	kind: 'drum' | 'note',
	key: string | number
)}
	<button
		type="button"
		data-row={row}
		data-column={column}
		aria-pressed={on}
		aria-label="{label}, step {column + 1}"
		tabindex={row === Math.min(focusRow, rowCount - 1) && column === focusColumn ? 0 : -1}
		onfocus={() => {
			focusRow = row;
			focusColumn = column;
		}}
		onpointerdown={(event) => padDown(event, kind, key, column, on)}
		onpointerenter={(event) => padEnter(event, kind, key, column, on)}
		oncontextmenu={(event) => {
			event.preventDefault();
			setPad(kind, key, column, false, false);
		}}
		onclick={(event) => {
			// A mouse or finger is handled on pointer down; this is for the keyboard (Space or Enter)
			if (event.detail === 0) setPad(kind, key, column, !on, true);
		}}
		style:--pad={colour}
		class="pad h-6 min-w-0 flex-1 touch-none rounded-md border-2 transition-all duration-100 outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {barGap(
			column
		)} {on
			? 'pad-on border-transparent'
			: column === here
				? 'border-primary/50 bg-primary/25'
				: 'border-muted-foreground/25 bg-muted hover:border-primary/70'}"
		class:pad-pop={on && popMoves}
		class:pad-hit={on && column === here && popMoves}
	></button>
{/snippet}

<!-- A small round button with a tooltip, for the buttons that are only a picture -->
{#snippet iconButton(
	label: string,
	icon: 'shuffle' | 'trash-2' | 'undo-2' | 'redo-2' | 'plus' | 'copy-plus' | 'x',
	action: () => void,
	off = false
)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-label={label}
					disabled={readonly || off}
					onclick={action}
					class="grid size-9 place-items-center rounded-full border-2 border-muted-foreground/40 transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
				>
					<SetIcon name={icon} class="size-4" />
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{label}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

<!-- Mute (M) and solo (S) for one row of the grid -->
{#snippet channel(row: string, name: string)}
	<span class="flex shrink-0 items-center gap-0.5">
		<button
			type="button"
			aria-pressed={Boolean(muted[row])}
			aria-label="Mute {name}"
			onclick={() => (muted[row] = !muted[row])}
			class="size-5 rounded text-[10px] leading-none font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/60 {muted[
				row
			]
				? 'bg-destructive text-background'
				: 'bg-muted text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted-foreground/30 [@media(hover:none)]:opacity-100'}"
		>
			M
		</button>
		<button
			type="button"
			aria-pressed={Boolean(soloed[row])}
			aria-label="Solo {name}"
			onclick={() => (soloed[row] = !soloed[row])}
			class="size-5 rounded text-[10px] leading-none font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/60 {soloed[
				row
			]
				? 'bg-primary text-primary-foreground'
				: 'bg-muted text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted-foreground/30 [@media(hover:none)]:opacity-100'}"
		>
			S
		</button>
		<input
			type="range"
			min="0"
			max="100"
			step="5"
			value={levels[row] ?? 100}
			disabled={readonly}
			aria-label="Volume of {name}"
			title="Volume: {levels[row] ?? 100}%"
			oninput={(event) => setRowLevel(row, Number(event.currentTarget.value))}
			class="ml-1 h-1.5 w-10 accent-primary {(levels[row] ?? 100) === 100
				? 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100'
				: ''}"
		/>
	</span>
{/snippet}

<Tooltip.Provider delayDuration={200}>
	<div class="space-y-3" use:ownMenu={{ label: 'Beat menu', entries: toolMenu }}>
		<OwnMenu />
		<!-- The console: play, the pictures of the sound, the knobs, and the buttons -->
		<Card class="space-y-2 p-3">
			<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<button
					type="button"
					onclick={playing ? stop : play}
					disabled={loading || exporting}
					aria-label={playing ? 'Stop' : 'Play'}
					class="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-primary/50 active:scale-95 disabled:opacity-60"
				>
					{#if loading}
						<span class="text-sm font-bold">…</span>
					{:else if playing}
						<SetIcon name="square" class="size-6" />
					{:else}
						<SetIcon name="play" class="size-7" />
					{/if}
				</button>

				<BeatScope
					active={playing}
					getWave={() => latest(engine?.wave)}
					getBars={() => latest(engine?.bars)}
				/>
				<LevelMeters active={playing} getLevels={meterLevels} colours={meterColours} />

				<!-- The knobs: how the beat plays, then the effects -->
				<div class="flex flex-wrap items-start gap-x-1 gap-y-1">
					<Knob
						bind:value={tempo}
						min={TEMPO_MIN}
						max={TEMPO_MAX}
						label="Speed"
						shown="{tempo} bpm"
						colour="var(--cat-make)"
						help="How fast the beat plays, in beats per minute (bpm). Higher is faster."
						reset={100}
						onchange={audition}
					/>
					<Knob
						bind:value={swing}
						min={0}
						max={SWING_MAX}
						label="Swing"
						shown="{swing}%"
						colour="var(--cat-me)"
						help="Delays every second step to make the beat bounce, like a shuffle. 0 is perfectly even."
						reset={0}
						onchange={audition}
					/>
					<span class="mx-1 h-12 w-px self-center bg-muted-foreground/30" aria-hidden="true"></span>
					{#each EFFECTS as effect (effect.id)}
						<Knob
							bind:value={fx[effect.id]}
							min={0}
							max={100}
							label={effect.label}
							shown="{fx[effect.id]}%"
							colour={EFFECT_COLOURS[effect.id]}
							help={effect.help}
							reset={effect.start}
							onchange={audition}
						/>
					{/each}
				</div>

				<span class="ml-auto flex flex-wrap items-center gap-2">
					<Popover.Root>
						<Popover.Trigger
							aria-label="How to make a beat"
							class="grid size-9 place-items-center rounded-full border-2 border-muted-foreground/40 transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50"
						>
							<SetIcon name="circle-help" class="size-4" />
						</Popover.Trigger>
						<Popover.Content>
							<p class="font-semibold">How to make a beat</p>
							<ol class="mt-1 list-decimal space-y-0.5 pl-5">
								<li>Click squares to switch them on. Each column is one step.</li>
								<li>Press the round <strong>Play</strong> button. The beat loops.</li>
								<li>
									Top rows are drums, bottom rows are notes. <strong>M</strong> mutes a row and
									<strong>S</strong> plays only that row.
								</li>
								<li>
									Drag a knob up or down, or turn the mouse wheel over it. Double-click or
									middle-click puts it back.
								</li>
								<li>
									<strong>A B C D</strong> are patterns. Add them to the <strong>Song</strong> to play
									them one after another.
								</li>
								<li>
									Ctrl+Z undoes and Ctrl+Y redoes. Press <strong>Save</strong> (or Ctrl+S) to keep it.
								</li>
							</ol>
						</Popover.Content>
					</Popover.Root>
					<KnobTipsToggle />
					{@render iconButton('Undo (Ctrl+Z)', 'undo-2', undo, history.undoCount === 0)}
					{@render iconButton('Redo (Ctrl+Y)', 'redo-2', redo, history.redoCount === 0)}
					<Popover.Root>
						<Popover.Trigger
							disabled={readonly}
							class="h-9 rounded-full border-2 border-muted-foreground/40 px-3 text-sm font-semibold transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
						>
							Presets
						</Popover.Trigger>
						<Popover.Content>
							<p class="font-semibold">Sound presets</p>
							<p class="text-xs text-muted-foreground">Sets reverb, echo, muffle and crunch.</p>
							<div class="mt-2 grid grid-cols-2 gap-1.5">
								{#each EFFECT_PRESETS as preset (preset.id)}
									<button
										type="button"
										onclick={() => usePreset(preset.id)}
										class="flex items-center gap-2 rounded-lg border-2 border-muted-foreground/30 px-2 py-1 text-left text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
									>
										<span aria-hidden="true">{preset.emoji}</span>
										{preset.label}
									</button>
								{/each}
							</div>
						</Popover.Content>
					</Popover.Root>
					<Popover.Root>
						<Popover.Trigger
							disabled={readonly || exporting || loading}
							aria-label={exporting ? 'Making the file…' : 'Download'}
							class="grid size-9 place-items-center rounded-full border-2 border-muted-foreground/40 transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
						>
							<SetIcon name="download" class="size-4" />
						</Popover.Trigger>
						<Popover.Content class="w-72">
							<p class="font-semibold">Download your beat</p>
							<div class="mt-2 space-y-2">
								<button
									type="button"
									onclick={() => void exportWav()}
									class="w-full rounded-lg border-2 border-muted-foreground/30 px-3 py-2 text-left text-sm outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
								>
									<strong>Sound (.wav)</strong>
									<span class="block text-xs text-muted-foreground">
										Plays anywhere, with your effects.
									</span>
								</button>
								<button
									type="button"
									onclick={() => void exportMidi()}
									class="w-full rounded-lg border-2 border-muted-foreground/30 px-3 py-2 text-left text-sm outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
								>
									<strong>Notes (.mid)</strong>
									<span class="block text-xs text-muted-foreground">
										For music programs such as MuseScore or LMMS. They use their own sounds, and
										your effects are not included.
									</span>
								</button>
							</div>
						</Popover.Content>
					</Popover.Root>
					{@render iconButton('Surprise me', 'shuffle', surprise)}
					{@render iconButton('Clear this pattern', 'trash-2', clearAll)}
					{#if readonly}
						<Badge>Read only</Badge>
					{:else if !standalone}
						<SaveButton
							bind:this={saver}
							value={serialized}
							{dirty}
							onsaved={(value: string) => {
								saved = value;
							}}
						/>
					{/if}
				</span>
			</div>

			<!-- Instruments (a drawing each, a tip shows on hover when tips are on) and where the beat is -->
			<div
				class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-muted-foreground/20 pt-2"
			>
				<!-- The tracks: each is an instrument with its own notes. Pick one to edit it. -->
				<div class="flex items-center gap-1.5" role="group" aria-label="Tracks">
					{#each tracks as item, index (index)}
						<Tooltip.Root disabled={!knobTips.on}>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										aria-pressed={index === activeTrack}
										aria-label="Track {index + 1}: {instrumentOf(item.instrument).label}"
										onclick={() => (activeTrack = index)}
										class="grid size-10 place-items-center rounded-xl border-2 text-xl transition-all outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {index ===
										activeTrack
											? 'border-primary bg-primary/20 shadow-md'
											: 'border-muted-foreground/30 hover:border-primary/70'}"
									>
										<InstrumentGlyph id={item.instrument} class="size-6" />
									</button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content class="max-w-60">
								<strong>Track {index + 1}: {instrumentOf(item.instrument).label}.</strong>
								{instrumentOf(item.instrument).help}
							</Tooltip.Content>
						</Tooltip.Root>
					{/each}
					{#if tracks.length < MAX_TRACKS && !readonly}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										aria-label="Add an instrument"
										onclick={addTrack}
										class="grid size-10 place-items-center rounded-xl border-2 border-dashed border-muted-foreground/40 text-xl font-bold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
									>
										+
									</button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>Add an instrument</Tooltip.Content>
						</Tooltip.Root>
					{/if}
					{#if tracks.length > 1 && !readonly}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										aria-label="Remove track {activeTrack + 1}"
										onclick={() => removeTrack(activeTrack)}
										class="grid size-10 place-items-center rounded-xl border-2 border-muted-foreground/30 outline-none hover:border-destructive focus-visible:ring-4 focus-visible:ring-primary/50"
									>
										<SetIcon name="trash-2" class="size-4" />
									</button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>Remove track {activeTrack + 1}</Tooltip.Content>
						</Tooltip.Root>
					{/if}
				</div>
				<span class="h-8 w-px bg-muted-foreground/30" aria-hidden="true"></span>
				<!-- The instrument of the track being edited (a drawing each, a tip shows on hover when tips are on) -->
				<ToggleGroup
					bind:value={tracks[activeTrack].instrument}
					aria-labelledby="bm-instrument-label"
					class="gap-1.5"
				>
					<span id="bm-instrument-label" class="sr-only">
						Instrument for the track being edited
					</span>
					{#each INSTRUMENTS as item (item.id)}
						<Tooltip.Root disabled={!knobTips.on}>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<span {...props}>
										<ToggleGroupItem
											value={item.id}
											aria-label={item.label}
											disabled={readonly}
											class="size-9 justify-center rounded-full p-0 text-lg"
										>
											<InstrumentGlyph id={item.id} class="size-5" />
										</ToggleGroupItem>
									</span>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content class="max-w-60">
								<strong>{item.label}.</strong>
								{item.help}
							</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</ToggleGroup>

				<span class="ml-auto flex flex-wrap items-center gap-2" aria-live="off">
					<Badge>Step {current < 0 ? '–' : current + 1} of {STEPS}</Badge>
					<Badge>{hits} {hits === 1 ? 'hit' : 'hits'}</Badge>
				</span>
			</div>

			<!-- Patterns (A to D), the song they make, and the scale of the notes -->
			<div
				class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-muted-foreground/20 pt-2"
			>
				<div class="flex items-center gap-1.5" role="group" aria-label="Patterns">
					{#each LETTERS.slice(0, patterns.length) as letter, index (index)}
						<button
							type="button"
							aria-pressed={index === activePattern}
							aria-label="Pattern {letter}"
							onclick={() => (activePattern = index)}
							class="relative grid size-9 place-items-center rounded-lg border-2 text-sm font-bold transition-all outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {index ===
							activePattern
								? 'border-primary bg-primary/20 shadow-md'
								: 'border-muted-foreground/30 hover:border-primary/70'}"
						>
							{letter}
							{#if playing && playingPattern === index}
								<span
									class="absolute -top-1 -right-1 size-2.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]"
								></span>
							{/if}
						</button>
					{/each}
					{@render iconButton(
						'New empty pattern',
						'plus',
						() => addPattern(false),
						patterns.length >= MAX_PATTERNS
					)}
					{@render iconButton(
						'New pattern, a copy of this one',
						'copy-plus',
						() => addPattern(true),
						patterns.length >= MAX_PATTERNS
					)}
					{@render iconButton(
						`Remove pattern ${LETTERS[activePattern]}`,
						'trash-2',
						() => removePattern(activePattern),
						patterns.length <= 1
					)}
				</div>
				<span class="h-8 w-px bg-muted-foreground/30" aria-hidden="true"></span>
				<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Song">
					<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">Song</span>
					{#each song as item, slot (slot)}
						<button
							type="button"
							disabled={readonly}
							aria-label="Song step {slot + 1}: pattern {LETTERS[item]}. Press to change it."
							onclick={() => nextInSong(slot)}
							class="grid size-7 place-items-center rounded-md border-2 text-xs font-bold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {songPlays &&
							playing &&
							playingSlot === slot
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-muted-foreground/40 hover:border-primary'}"
						>
							{LETTERS[item]}
						</button>
					{/each}
					{@render iconButton(
						`Add pattern ${LETTERS[activePattern]} to the song`,
						'plus',
						addToSong,
						song.length >= MAX_SONG
					)}
					{@render iconButton('Remove the last song step', 'x', removeFromSong, song.length === 0)}
					{#if song.length > 0}
						<button
							type="button"
							aria-pressed={loopOne}
							onclick={() => (loopOne = !loopOne)}
							class="h-7 rounded-full border-2 px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {loopOne
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-muted-foreground/40 hover:border-primary'}"
						>
							Loop this pattern
						</button>
					{:else}
						<span class="text-xs text-muted-foreground">Add patterns to make a song</span>
					{/if}
				</div>
				<div class="ml-auto flex items-center gap-1.5" role="group" aria-label="Scale">
					<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">Scale</span>
					{#each SCALES as item (item.id)}
						<button
							type="button"
							aria-pressed={scale === item.id}
							disabled={readonly}
							onclick={() => (scale = item.id)}
							class="h-7 rounded-full border-2 px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-60 {scale ===
							item.id
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-muted-foreground/40 hover:border-primary'}"
						>
							{item.label}
						</button>
					{/each}
				</div>
			</div>
		</Card>

		{#if loadError}
			<p role="alert" class="font-semibold text-destructive">{loadError}</p>
		{/if}
		{#if sound.settings.volume === 0}
			<p role="status" class="rounded border-2 border-muted-foreground/50 p-2">
				Your sound volume is 0, so you will hear nothing. You can turn it up in
				<a href={resolve('/(member)/account')} class="underline">Account, then Comfort</a>.
			</p>
		{/if}

		<!-- The grid. The arrow keys move between the squares and Space or Enter switches one. -->
		<Card class="overflow-x-auto p-2">
			<section aria-label="The beat">
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<div
					bind:this={gridElement}
					class="min-w-[44rem] space-y-1"
					onkeydown={arrow}
					role="group"
					aria-label="Steps"
				>
					<!-- The step counter: a dot for each step, and a bigger one for each beat. Its height is fixed so
					the dots changing size never move the page. -->
					<div class="flex h-3 items-center gap-1" aria-hidden="true">
						<span class="w-32 shrink-0"></span>
						{#each columns as column (column)}
							<span class="flex h-3 flex-1 items-center justify-center {barGap(column)}">
								<span
									class="rounded-full transition-all duration-100 {column === here
										? 'size-2.5 bg-primary shadow-[0_0_10px_var(--primary)]'
										: column % 4 === 0
											? 'size-2 bg-muted-foreground/70'
											: 'size-1.5 bg-muted-foreground/40'}"
								></span>
							</span>
						{/each}
					</div>
					{#each visibleDrums as drum, index (drum.id)}
						{@const hitting = here >= 0 && drumRows[drum.id]?.[here] === '1' && audible(drum.id)}
						<div class="group flex items-center gap-1">
							<span class="flex w-32 shrink-0 items-center gap-1">
								<Tooltip.Root disabled={!knobTips.on}>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<span
												{...props}
												class="grid size-7 shrink-0 place-items-center transition-transform duration-100 {hitting
													? 'scale-125'
													: ''}"
												style:color="color-mix(in oklab, {DRUM_COLOURS[drum.id] ?? 'var(--primary)'} 55%,
												var(--foreground))"
												style:filter={hitting
													? `drop-shadow(0 0 6px ${DRUM_COLOURS[drum.id] ?? 'var(--primary)'})`
													: undefined}
											>
												<DrumGlyph id={drum.id} class="size-6" />
											</span>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content class="max-w-60">
										<strong>{drum.label}.</strong>
										{drum.help}
									</Tooltip.Content>
								</Tooltip.Root>
								{@render channel(drum.id, drum.label)}
							</span>
							{#each columns as column (column)}
								{@render cell(
									index,
									column,
									drumRows[drum.id]?.[column] === '1',
									drum.label,
									DRUM_COLOURS[drum.id] ?? 'var(--primary)',
									'drum',
									drum.id
								)}
							{/each}
						</div>
					{/each}
					{#if hiddenDrums > 0 || showAllDrums}
						<button
							type="button"
							onclick={() => (showAllDrums = !showAllDrums)}
							class="rounded-full px-3 py-0.5 text-xs font-semibold text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary/60"
						>
							{showAllDrums ? 'Hide the unused drums' : `Show ${hiddenDrums} more drums`}
						</button>
					{/if}
					<div class="my-1.5 border-t-2 border-dashed border-muted-foreground/30"></div>
					{#each noteNames as note, index (index)}
						<div class="group flex items-center gap-1">
							<span class="flex w-32 shrink-0 items-center gap-1">
								<span
									class="w-7 shrink-0 text-center text-xs font-bold"
									style:color="color-mix(in oklab, {NOTE_COLOURS[index]} 60%, var(--foreground))"
								>
									{note}
								</span>
								{#if index === 0}
									{@render channel(`track-${activeTrack}`, instrument.label)}
								{/if}
							</span>
							{#each columns as column (column)}
								{@render cell(
									visibleDrums.length + index,
									column,
									trackNotes[index]?.[column] === '1',
									`${instrument.label} ${note}`,
									NOTE_COLOURS[index],
									'note',
									index
								)}
							{/each}
						</div>
					{/each}
				</div>
			</section>
		</Card>

		<p class="text-sm text-muted-foreground">Instrument sounds: {INSTRUMENT_CREDIT}.</p>
	</div>
</Tooltip.Provider>

<style>
	/* A switched-on pad is filled with its colour and glows. A pad that is playing right now swells. */
	.pad-on {
		background: var(--pad);
		box-shadow: 0 0 14px color-mix(in oklab, var(--pad) 60%, transparent);
	}
	.pad-hit {
		transform: scale(1.15);
		filter: brightness(1.25);
	}
	.pad-pop {
		animation: pad-pop 0.25s ease-out;
	}
	@keyframes pad-pop {
		0% {
			transform: scale(0.6);
		}
		60% {
			transform: scale(1.18);
		}
		100% {
			transform: scale(1);
		}
	}
</style>
