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
	import BeatScope from '#lib/components/BeatScope.svelte';
	import Knob from '#lib/components/Knob.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import { ToggleGroup, ToggleGroupItem } from '#lib/components/ui/toggle-group/index.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { playbackGain } from '#lib/audio.ts';
	import {
		DRUMS,
		EFFECTS,
		INSTRUMENT_CREDIT,
		blankTrack,
		INSTRUMENTS,
		MAX_TRACKS,
		instrumentUrl,
		scaleNotes,
		STEPS,
		SWING_MAX,
		TEMPO_MAX,
		TEMPO_MIN,
		type BeatProject,
		type Effects,
		type Track
	} from '#lib/beat.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';

	// `standalone` is for a page that is not a saved project (the challenges): no Save button.
	let {
		initial,
		readonly,
		standalone = false
	}: {
		initial: BeatProject;
		readonly: boolean;
		standalone?: boolean;
	} = $props();

	// The beat now, and the saved one (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let tempo = $state(initial.tempo);
	// svelte-ignore state_referenced_locally
	let swing = $state(initial.swing);
	// svelte-ignore state_referenced_locally
	let drumRows = $state<Record<string, string>>({ ...initial.drums });
	// The instruments with notes (up to MAX_TRACKS), and the one being edited now
	// svelte-ignore state_referenced_locally
	let tracks = $state<Track[]>(
		initial.tracks.map((item) => ({ instrument: item.instrument, notes: [...item.notes] }))
	);
	let activeTrack = $state(0);
	// svelte-ignore state_referenced_locally
	let fx = $state<Effects>({ ...initial.effects });
	// Mute and solo are for listening only, so they are not saved. Each track's notes share one switch.
	let muted = $state<Record<string, boolean>>({});
	let soloed = $state<Record<string, boolean>>({});
	const anySolo = $derived(Object.values(soloed).some(Boolean));
	const audible = (row: string): boolean => !muted[row] && (!anySolo || Boolean(soloed[row]));

	const beat = $derived<BeatProject>({
		tempo,
		swing,
		drums: drumRows,
		tracks,
		effects: fx
	});
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));
	let serialized = $derived(JSON.stringify(beat));
	let dirty = $derived(!readonly && !standalone && serialized !== saved);

	// The track being edited, its instrument and the names of its 8 note rows
	const instrumentOf = (id: string) => INSTRUMENTS.find((item) => item.id === id) ?? INSTRUMENTS[0];
	const track = $derived(tracks[activeTrack] ?? tracks[0]);
	const instrument = $derived(instrumentOf(track.instrument));
	const noteNames = $derived(scaleNotes(instrument.octave));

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
			track.notes[index] = put(track.notes[index], column, value);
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
	function clearAll(): void {
		for (const id of Object.keys(drumRows)) drumRows[id] = '0'.repeat(STEPS);
		for (const item of tracks) item.notes = item.notes.map(() => '0'.repeat(STEPS));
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
		activeTrack = tracks.length - 1;
	}
	function removeTrack(index: number): void {
		if (readonly || tracks.length <= 1) return;
		tracks.splice(index, 1);
		samplers.splice(index, 1)[0]?.dispose();
		samplerFor.splice(index, 1);
		// Mute and solo are kept by track number, so they start again
		for (const key of Object.keys(muted)) if (key.startsWith('track-')) delete muted[key];
		for (const key of Object.keys(soloed)) if (key.startsWith('track-')) delete soloed[key];
		activeTrack = Math.min(activeTrack, tracks.length - 1);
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
		// For the pictures of the sound (BeatScope)
		wave: ToneModule.Analyser;
		bars: ToneModule.Analyser;
	};
	let engine: Engine | undefined;
	// One sampler for each track, and the instrument each one was loaded for
	let samplers: (ToneModule.Sampler | undefined)[] = [];
	let samplerFor: string[] = [];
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
				// The chain, in order: effects first, then one volume control and a limiter, so the beat is
				// never louder than the site's volume allows, however many drums hit at once
				const input = new tone.Gain(1);
				const filter = new tone.Filter(20000, 'lowpass');
				const crunch = new tone.Distortion({ distortion: 0.7, wet: 0 });
				const echo = new tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.4, wet: 0 });
				const reverb = new tone.Freeverb({ roomSize: 0.85, dampening: 3000, wet: 0 });
				const gain = new tone.Gain(playbackGain(sound.settings.volume));
				const limiter = new tone.Limiter(-3);
				input.chain(filter, crunch, echo, reverb, gain, limiter, tone.getDestination());
				const wave = new tone.Analyser('waveform', 128);
				const bars = new tone.Analyser('fft', 32);
				limiter.connect(wave);
				limiter.connect(bars);
				let players!: ToneModule.Players;
				await waitFor((done, failed) => {
					players = new tone.Players({
						urls: Object.fromEntries(DRUMS.map((drum) => [drum.id, `${drum.id}.wav`])),
						baseUrl: instrumentUrl('drums'),
						onload: done,
						onerror: failed
					}).connect(input);
				});
				engine = { tone, input, filter, crunch, echo, reverb, gain, limiter, players, wave, bars };
				applyEffects();
			}
			// Loads the notes of each track's instrument (again if the instrument was changed)
			const { tone, input } = engine;
			await Promise.all(
				tracks.map((item, index) => {
					if (samplerFor[index] === item.instrument && samplers[index]) return Promise.resolve();
					samplers[index]?.dispose();
					samplers[index] = undefined;
					samplerFor[index] = '';
					const chosen = instrumentOf(item.instrument);
					return waitFor((done, failed) => {
						samplers[index] = new tone.Sampler({
							urls: Object.fromEntries(
								Object.entries(chosen.notes).map(([note, file]) => [note, `${file}.wav`])
							),
							baseUrl: instrumentUrl(chosen.id),
							release: 0.5,
							onload: done,
							onerror: failed
						}).connect(input);
					}).then(() => {
						samplerFor[index] = item.instrument;
					});
				})
			);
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
	let step = 0;

	// Called by the clock for every step. `time` is exactly when the step must sound.
	function playStep(time: number): void {
		if (!engine) return;
		const column = step % STEPS;
		step += 1;
		for (const drum of DRUMS) {
			if (drumRows[drum.id]?.[column] === '1' && audible(drum.id))
				engine.players.player(drum.id).start(time);
		}
		tracks.forEach((item, trackIndex) => {
			const sampler = samplers[trackIndex];
			if (!sampler?.loaded || !audible(`track-${trackIndex}`)) return;
			const names = scaleNotes(instrumentOf(item.instrument).octave);
			item.notes.forEach((row, index) => {
				if (row[column] === '1') sampler.triggerAttackRelease(names[index], '16n', time);
			});
		});
		// The picture is drawn when the sound is heard, not when it is scheduled
		engine.tone.getDraw().schedule(() => (current = column), time);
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
		if (playing || loading) return;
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
	}

	// Plays one note of the instrument, so you can hear a square as it is switched on
	async function preview(row: number): Promise<void> {
		if (!playing && !(await loadEngine())) return;
		const sampler = samplers[activeTrack];
		if (!engine || !sampler?.loaded) return;
		await engine.tone.start();
		applyEffects();
		sampler.triggerAttackRelease(noteNames[row], '8n');
	}

	// Turns the knobs into the numbers Tone.js wants. Muffle closes a low-pass filter from fully
	// open (20 000 Hz) down to 300 Hz; the others are how much of the effect is mixed in.
	function applyEffects(): void {
		if (!engine) return;
		engine.filter.frequency.rampTo(20000 * Math.pow(0.015, fx.filter / 100), 0.05);
		engine.crunch.wet.value = fx.crunch / 100;
		engine.echo.wet.value = (fx.echo / 100) * 0.6;
		engine.reverb.wet.value = (fx.reverb / 100) * 0.7;
		engine.gain.gain.value = playbackGain(sound.settings.volume) * (fx.volume / 100);
	}

	// Tempo and swing change the beat as it plays, and the knobs and the site volume follow at once
	$effect(() => {
		// Read every knob first. If this stopped before reading them (because the engine is not loaded
		// yet), Svelte would never learn that this depends on them, and they would not update live.
		const wanted = { tempo, swing };
		void [fx.volume, fx.reverb, fx.echo, fx.filter, fx.crunch, sound.settings.volume];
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
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.stop();
		transport.cancel();
		for (const sampler of samplers) sampler?.dispose();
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
	export function setBeat(next: BeatProject): void {
		tempo = next.tempo;
		swing = next.swing;
		drumRows = { ...next.drums };
		tracks = next.tracks.map((item) => ({ instrument: item.instrument, notes: [...item.notes] }));
		activeTrack = 0;
		fx = { ...next.effects };
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();
	function keydown(event: KeyboardEvent): void {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			if (!readonly && !standalone) saver?.save();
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
	const INSTRUMENT_EMOJI: Record<string, string> = {
		glockenspiel: '✨',
		xylophone: '🌈',
		marimba: '🪵',
		kalimba: '🎶',
		ocarina: '🫧',
		harp: '🎼'
	};
	const popMoves = $derived(motion.allowed('screens'));

	// Fills the grid with a random beat to start from: drums mostly on the beat, a few notes
	function surprise(): void {
		const chance: Record<string, number> = {
			kick: 0.25,
			snare: 0.15,
			'hihat-closed': 0.5,
			'hihat-open': 0.06
		};
		const row = (probability: number): string =>
			columns.map(() => (Math.random() < probability ? '1' : '0')).join('');
		for (const drum of DRUMS) drumRows[drum.id] = row(chance[drum.id] ?? 0.07);
		for (const item of tracks) item.notes = item.notes.map(() => row(0.1));
	}
	const hits = $derived(
		[...Object.values(drumRows), ...tracks.flatMap((item) => item.notes)].reduce(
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
			: column === current
				? 'border-primary/50 bg-primary/25'
				: 'border-muted-foreground/25 bg-muted hover:border-primary/70'}"
		class:pad-pop={on && popMoves}
		class:pad-hit={on && column === current && popMoves}
	></button>
{/snippet}

<!-- A small round button with a tooltip, for the buttons that are only a picture -->
{#snippet iconButton(label: string, icon: 'shuffle' | 'trash-2', action: () => void)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-label={label}
					disabled={readonly}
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
	<span class="flex shrink-0 gap-0.5">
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
	</span>
{/snippet}

<Tooltip.Provider delayDuration={200}>
	<div class="space-y-3">
		<!-- The console: play, the pictures of the sound, the knobs, and the buttons -->
		<Card class="space-y-2 p-3">
			<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<button
					type="button"
					onclick={playing ? stop : play}
					disabled={loading}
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

				<!-- The knobs: how the beat plays, then the effects -->
				<div class="flex flex-wrap items-start gap-x-1 gap-y-1">
					<Knob
						bind:value={tempo}
						min={TEMPO_MIN}
						max={TEMPO_MAX}
						label="Speed"
						shown="{tempo} bpm"
						colour="var(--cat-make)"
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
								<li>Drag a knob up or down, or use the arrow keys. Double-click puts it back.</li>
								<li>Press <strong>Save</strong> (or Ctrl+S) to keep it.</li>
							</ol>
						</Popover.Content>
					</Popover.Root>
					{@render iconButton('Surprise me', 'shuffle', surprise)}
					{@render iconButton('Clear the grid', 'trash-2', clearAll)}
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

			<!-- Instruments (a picture each, the name shows on hover) and where the beat is -->
			<div
				class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-muted-foreground/20 pt-2"
			>
				<!-- The tracks: each is an instrument with its own notes. Pick one to edit it. -->
				<div class="flex items-center gap-1.5" role="group" aria-label="Tracks">
					{#each tracks as item, index (index)}
						<Tooltip.Root>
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
										<span aria-hidden="true">{INSTRUMENT_EMOJI[item.instrument] ?? '🎵'}</span>
									</button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>
								Track {index + 1}: {instrumentOf(item.instrument).label}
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
				<!-- The instrument of the track being edited (a picture each, the name shows on hover) -->
				<ToggleGroup
					bind:value={tracks[activeTrack].instrument}
					aria-labelledby="bm-instrument-label"
					class="gap-1.5"
				>
					<span id="bm-instrument-label" class="sr-only">
						Instrument for the track being edited
					</span>
					{#each INSTRUMENTS as item (item.id)}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<span {...props}>
										<ToggleGroupItem
											value={item.id}
											aria-label={item.label}
											disabled={readonly}
											class="size-9 justify-center rounded-full p-0 text-lg"
										>
											<span aria-hidden="true">{INSTRUMENT_EMOJI[item.id] ?? '🎵'}</span>
										</ToggleGroupItem>
									</span>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>{item.label}</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</ToggleGroup>

				<span class="ml-auto flex flex-wrap items-center gap-2" aria-live="off">
					<Badge>Step {current < 0 ? '–' : current + 1} of {STEPS}</Badge>
					<Badge>{hits} {hits === 1 ? 'hit' : 'hits'}</Badge>
				</span>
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
					class="min-w-[40rem] space-y-1"
					onkeydown={arrow}
					role="group"
					aria-label="Steps"
				>
					<!-- The step counter: a dot for each step, and a bigger one for each beat. Its height is fixed so
					the dots changing size never move the page. -->
					<div class="flex h-3 items-center gap-1" aria-hidden="true">
						<span class="w-20 shrink-0"></span>
						{#each columns as column (column)}
							<span class="flex h-3 flex-1 items-center justify-center {barGap(column)}">
								<span
									class="rounded-full transition-all duration-100 {column === current
										? 'size-2.5 bg-primary shadow-[0_0_10px_var(--primary)]'
										: column % 4 === 0
											? 'size-2 bg-muted-foreground/70'
											: 'size-1.5 bg-muted-foreground/40'}"
								></span>
							</span>
						{/each}
					</div>
					{#each visibleDrums as drum, index (drum.id)}
						{@const hitting = playing && drumRows[drum.id]?.[current] === '1' && audible(drum.id)}
						<div class="group flex items-center gap-1">
							<span class="flex w-20 shrink-0 items-center gap-1">
								<Tooltip.Root>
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
									<Tooltip.Content>{drum.label}</Tooltip.Content>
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
							<span class="flex w-20 shrink-0 items-center gap-1">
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
									track.notes[index]?.[column] === '1',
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
