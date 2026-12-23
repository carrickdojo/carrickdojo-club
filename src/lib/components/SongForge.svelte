<script lang="ts">
	// Song Maker: build a whole song from lanes. Each lane is a drum kit or one instrument, and has a
	// row of bars on the timeline. Every bar has its own notes (16 steps of them), so changing one
	// bar never changes another; to repeat a part, copy a bar. Click a bar to open it in the grid
	// below, make notes there, and press Play.
	// The owner of a song project can save it; anyone it is shared with can play and change it but
	// not save.
	//
	// How it works: `lanes` holds everything (see song.ts: the notes are like MIDI notes). Play
	// starts the Tone.js "Transport", a clock that calls `playStep` for every step (a sixteenth of
	// a beat). `playStep` finds each lane's notes for the bar that is sounding and plays the
	// notes that start in that step (`triggerSongStep`, shared with the beat maker's engine
	// file). Tone.js is big, so it is only loaded when it is first needed (see `loadEngine`).
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import type * as ToneModule from 'tone';
	import ContextMenu from '#lib/components/ContextMenu.svelte';
	import SheetMusic from '#lib/components/SheetMusic.svelte';
	import DrumGlyph from '#lib/components/DrumGlyph.svelte';
	import InstrumentGlyph from '#lib/components/InstrumentGlyph.svelte';
	import Knob from '#lib/components/Knob.svelte';
	import KnobTipsToggle from '#lib/components/KnobTipsToggle.svelte';
	import LevelMeters from '#lib/components/LevelMeters.svelte';
	import OwnMenu from '#lib/components/OwnMenu.svelte';
	import SongMap from '#lib/components/SongMap.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import PianoRoll from '#lib/components/PianoRoll.svelte';
	import ChordPicker from '#lib/components/ChordPicker.svelte';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import { Pane, PaneGroup, PaneResizer } from 'paneforge';
	import { Toaster, toast } from 'svelte-sonner';
	import { tinykeys } from 'tinykeys';
	import MasterVolume from '#lib/components/MasterVolume.svelte';
	import SongMenuBar from '#lib/components/SongMenuBar.svelte';
	import SongPalette from '#lib/components/SongPalette.svelte';
	import SongScope from '#lib/components/SongScope.svelte';
	import type { ScopeMode } from '#lib/scope-modes.ts';
	import SongShortcuts from '#lib/components/SongShortcuts.svelte';
	import { look } from '#lib/look.svelte.ts';
	import { SONG_BINDINGS, TEMPO_PRESETS, type SongCommand } from '#lib/song-commands.ts';
	import { downloadMidi, downloadWav, playbackGain } from '#lib/audio.ts';
	import {
		applyLaneLevels,
		buildChain,
		DrumRack,
		instrumentOf,
		makeSampler,
		triggerSongStep,
		tuneChain,
		type SongRig
	} from '#lib/beat-engine.ts';
	import {
		DRUMS,
		EFFECTS,
		INSTRUMENT_CREDIT,
		INSTRUMENTS,
		SCALES,
		STEPS,
		SWING_MAX,
		TEMPO_MAX,
		TEMPO_MIN,
		scaleNotes,
		type Effects,
		type ScaleId
	} from '#lib/beat.ts';
	import { changeNotes, type ClipChange } from '#lib/clip-tools.ts';
	import {
		chordsInKey,
		isChord,
		KEYS,
		STAMPS,
		stampChord,
		type KeyName,
		type StampId
	} from '#lib/chords.ts';
	import { DRUM_KITS, evenRhythm, kitOf } from '#lib/drum-kits.ts';
	import { createHistory } from '#lib/history.svelte.ts';
	import { knobTips } from '#lib/knob-tips.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import type { IconName } from '#lib/icons/lucide.ts';
	import type { MenuEntry } from '#lib/menu.ts';
	import {
		estimateImport,
		midiToSong,
		scanMidi,
		type ImportOptions,
		type Scan
	} from '#lib/midi-import.ts';
	import { ownMenu, openOwnMenu, textEntries } from '#lib/own-menu.svelte.ts';
	import type { SheetOptions, SheetStaff } from '#lib/sheet-draw.ts';
	import {
		drumAtPosition,
		NOTE_VALUES,
		pitchAtPosition,
		restOn,
		splitIntoBars,
		stepsOf,
		type Accidental,
		type Clef,
		type NoteValueId
	} from '#lib/notation.ts';
	import { DRUM_NOTES, midiNumber, songToMidi } from '#lib/midi.ts';
	import { loadMotion, SPRING } from '#lib/animate.ts';
	import { SONG_TEMPLATES } from '#lib/song-templates.ts';
	import {
		addLoopToLane,
		laneFor,
		LOOP_CATEGORIES,
		LOOPS,
		type Loop,
		type LoopCategory
	} from '#lib/loops.ts';
	import {
		clipBars,
		moveClip,
		resizeClipTo,
		roomFor as clipRoom,
		setNoteBars,
		snapStep,
		SNAPS,
		splitClip,
		ZOOM_MAX,
		ZOOM_MIN,
		ZOOM_STEP,
		type SnapId
	} from '#lib/clip-edit.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import {
		barHasNotes,
		barNotes,
		laneNotes,
		blankLane,
		clipEnd,
		cleanClipName,
		CLIP_NAME_MAX,
		cleanSections,
		deleteBarInLane,
		fitLaneToBars,
		insertBarInLane,
		notesAtStep,
		setBarNotes,
		MAX_SECTIONS,
		SECTION_COLOURS,
		type Section,
		defaultVelocity,
		MAX_BAR_NOTES,
		MAX_CLIP_NOTES,
		localStep,
		MAX_CLIP_BARS,
		MAX_DRUM_LANES,
		MAX_INSTRUMENT_LANES,
		MAX_SONG_NOTES,
		drumForPitch,
		noteName,
		SONG_BARS_MAX,
		type Clip,
		type Lane,
		type SongNote,
		type SongProject
	} from '#lib/song.ts';

	// `standalone` is for a page that is not a saved project (the challenges): no Save button.
	let {
		initial,
		readonly,
		standalone = false,
		title = 'song'
	}: {
		initial: SongProject;
		readonly: boolean;
		standalone?: boolean;
		// The name of the saved project, used for the file name when the song is downloaded
		title?: string;
	} = $props();

	// A copy that shares nothing with the original, so changing one never changes the other
	const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

	// The song now, and the saved one (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let tempo = $state(initial.tempo);
	// svelte-ignore state_referenced_locally
	let swing = $state(initial.swing);
	// svelte-ignore state_referenced_locally
	let bars = $state(initial.bars);
	// svelte-ignore state_referenced_locally
	let fx = $state<Effects>({ ...initial.effects });
	// svelte-ignore state_referenced_locally
	let lanes = $state<Lane[]>(copy(initial.lanes));
	// svelte-ignore state_referenced_locally
	let key = $state<KeyName>(initial.key);
	// svelte-ignore state_referenced_locally
	let sections = $state<Section[]>(copy(initial.sections));
	// svelte-ignore state_referenced_locally
	let chords = $state<string[]>([...initial.chords]);

	const song = $derived<SongProject>({
		tempo,
		swing,
		bars,
		effects: fx,
		key,
		sections,
		chords,
		lanes
	});
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));
	let serialized = $derived(JSON.stringify(song));
	let dirty = $derived(!readonly && !standalone && serialized !== saved);

	// ---- what is being edited (none of this is saved) ----
	// The bar being edited in the grid: a lane and a bar of the timeline. It starts on the first bar
	// of the first instrument.
	// svelte-ignore state_referenced_locally
	let cursor = $state({
		lane: Math.max(
			0,
			initial.lanes.findIndex((item) => item.kind === 'instrument')
		),
		bar: 0
	});
	// The lane being edited (it follows the cursor)
	// svelte-ignore state_referenced_locally
	let activeLane = $state(cursor.lane);
	const lane = $derived(lanes[activeLane] ?? lanes[0]);
	const barNumber = $derived(Math.min(cursor.bar, bars - 1));
	// The notes of the bar being edited
	const barView = $derived(barNotes(lane, barNumber));
	// The clip that has this bar in it, if any (its length and loop are changed under the timeline)
	const clipHere = $derived(
		lane.clips.find(
			(other) => other.start < (barNumber + 1) * STEPS && clipEnd(other) > barNumber * STEPS
		)
	);
	// What the grid and the piano roll edit: the whole clip (all its bars of notes), or, where there is
	// no clip yet, the bar (the first note makes a clip)
	const editClip = $derived(clipHere);
	const editSteps = $derived(editClip ? editClip.bars * STEPS : STEPS);
	const editNotes = $derived(editClip ? editClip.notes : barView);
	const editLimit = $derived(editClip ? MAX_CLIP_NOTES : MAX_BAR_NOTES);
	// Hear the whole song (or the loop region), or only the bar being edited, looping
	let loopClip = $state(false);
	// Where the song starts when it is played (the bar picked by pressing the bar numbers), and the
	// helpers for playing: a click on every beat, a bar of clicks before it starts, and the
	// timeline following the playing bar
	let startBar = $state(0);
	const startAt = $derived(Math.min(startBar, bars - 1));
	let metronome = $state(false);
	let countIn = $state(false);
	// Whether the song starts again at the end (the Loop button). Off: it plays once and stops.
	let loopSong = $state(true);
	// The listening volume (for the speakers only, not part of the song) and the picture of the sound.
	// Both are remembered in this browser.
	let masterVolume = $state(100);
	let masterMuted = $state(false);
	let scopeMode = $state<ScopeMode>('bars');
	let paletteOpen = $state(false);
	let shortcutsOpen = $state(false);
	// How long the count-in is (bars) and which beats tick
	let countBars = $state<1 | 2>(1);
	let clickBeats = $state<'every' | 'first'>('every');
	let leadTotal = STEPS;
	// How far the timeline is scrolled sideways (for the overview), and the loudness of each track
	// while the song plays (for the small meters on the track names)
	let scrollX = $state(0);
	let trackLevels = $state<number[]>([]);
	// Taller tracks, for more room to see the notes in each clip
	let rowTall = $state(false);
	// The sound knobs (swing, volume, reverb ...) shown under the song, not only in More. Remembered in this browser.
	let knobsUnder = $state(true);
	function setKnobsUnder(value: boolean): void {
		knobsUnder = value;
		try {
			localStorage.setItem('song-forge-knobs', value ? '1' : '0');
		} catch {
			// Storage can be blocked; the choice then lasts until the page is closed
		}
	}
	let followOn = $state(true);
	// Whether the editor under the timeline is open
	let editing = $state(false);
	// Big buttons for younger members
	let big = $state(false);
	// A region of bars to loop, picked by dragging over the bar numbers. Undefined: the whole song.
	let loopFrom = $state<number>();
	let loopTo = $state<number>();
	const region = $derived(
		loopFrom === undefined || loopTo === undefined
			? undefined
			: {
					start: Math.min(bars - 1, Math.min(loopFrom, loopTo)),
					end: Math.min(bars - 1, Math.max(loopFrom, loopTo))
				}
	);
	// Mute and solo are for listening only, so they are not saved. They go by lane number.
	let muted = $state<Record<number, boolean>>({});
	// A drum silenced on its own, as `lane:drum` (not saved, like mute and solo)
	let drumMuted = $state<Record<string, boolean>>({});
	const drumAudible = (lane: number, drum: string): boolean => !drumMuted[`${lane}:${drum}`];
	let soloed = $state<Record<number, boolean>>({});
	const anySolo = $derived(Object.values(soloed).some(Boolean));
	const audible = (index: number): boolean => !muted[index] && (!anySolo || Boolean(soloed[index]));

	// The names of the lanes: the kit of a drums track ("Drums 1" and "Drums 2" in a song from before
	// kits), then each instrument's name
	function laneName(index: number): string {
		const item = lanes[index];
		if (!item) return '';
		if (item.name) return item.name;
		if (item.kind !== 'drums') return instrumentOf(item.instrument ?? '').label;
		// A drums track is named after its kit, with a number when two have the same kit
		if (!item.kit) return `Drums ${index + 1}`;
		const same = lanes.filter((one) => one.kind === 'drums' && one.kit === item.kit);
		const label = kitOf(item.kit).label;
		return same.length > 1 ? `${label} ${same.indexOf(item) + 1}` : label;
	}
	const barName = (index: number, bar: number): string => `${laneName(index)}, bar ${bar + 1}`;
	const instrumentLanes = $derived(lanes.filter((item) => item.kind === 'instrument').length);
	const drumLanes = $derived(lanes.filter((item) => item.kind === 'drums').length);

	// ---- lanes ----
	function addLane(): void {
		if (readonly || instrumentLanes >= MAX_INSTRUMENT_LANES) return;
		const unused = INSTRUMENTS.find((item) => !lanes.some((one) => one.instrument === item.id));
		lanes.push(blankLane('instrument', (unused ?? INSTRUMENTS[0]).id));
		select(lanes.length - 1, barNumber);
	}
	// Adds a drums track after the last drums track (the drums tracks always come first), with a kit
	function addDrumLane(kit: string): void {
		if (readonly || drumLanes >= MAX_DRUM_LANES) return;
		const at = drumLanes;
		lanes.splice(at, 0, blankLane('drums', undefined, kit));
		// The sounds of the tracks after it move down one place too
		for (const list of [drumPlayers, samplers, meters, samplerFor] as unknown[][])
			if (list.length > at) list.splice(at, 0, undefined);
		// The tracks after it have moved down one place, and so have their mute and solo
		const moved = (record: Record<number, boolean>): Record<number, boolean> =>
			Object.fromEntries(
				Object.entries(record).map(([key, value]) => [
					Number(key) >= at ? Number(key) + 1 : Number(key),
					value
				])
			);
		muted = moved(muted);
		soloed = moved(soloed);
		drumMuted = {};
		selection = undefined;
		select(at, barNumber);
	}
	// The choice of a new track: a tune track or one of the drum kits
	function openAddTrackMenu(event: MouseEvent): void {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		openOwnMenu(box.left, box.bottom + 4, 'Add a track', [
			{ heading: 'Add a track' },
			{
				label: 'Tune track',
				action: addLane,
				off: instrumentLanes >= MAX_INSTRUMENT_LANES
			},
			'separator',
			...DRUM_KITS.filter((kit) => kit.id !== 'all').map((kit): MenuEntry => ({
				label: kit.label,
				action: () => addDrumLane(kit.id),
				off: drumLanes >= MAX_DRUM_LANES
			}))
		]);
	}
	function removeLane(index: number): void {
		const item = lanes[index];
		if (readonly || !item) return;
		if (item.kind === 'instrument' ? instrumentLanes <= 1 : drumLanes <= 1) return;
		selection = undefined;
		lanes.splice(index, 1);
		dropLaneNodes(index);
		// Mute and solo go by lane number, so they start again
		muted = {};
		soloed = {};
		drumMuted = {};
		select(Math.min(activeLane, lanes.length - 1), cursor.bar);
	}
	// Gives a track a name of the member's own (an empty name goes back to the instrument's name)
	let renamingLane = $state<number | undefined>(undefined);
	function renameLane(index: number, text: string): void {
		renamingLane = undefined;
		const item = lanes[index];
		if (readonly || !item) return;
		const name = cleanClipName(text);
		if (name) item.name = name;
		else delete item.name;
	}
	function focusFirst(node: HTMLElement): void {
		node.focus();
	}
	function focusSelect(node: HTMLInputElement): void {
		node.focus();
		node.select();
	}
	// Makes a copy of an instrument track, with its clips, at the end
	function duplicateLane(index: number): void {
		const item = lanes[index];
		if (readonly || !item || item.kind !== 'instrument' || instrumentLanes >= MAX_INSTRUMENT_LANES)
			return;
		const copy = structuredClone($state.snapshot(item));
		if (songNotes + copy.clips.reduce((sum, one) => sum + one.notes.length, 0) > MAX_SONG_NOTES)
			return;
		lanes.push(copy);
		select(lanes.length - 1, barNumber);
	}
	// Opens the track menu from its button, in the same place a right-click would
	function openTrackMenu(event: MouseEvent): void {
		const button = event.currentTarget as HTMLElement;
		const box = button.getBoundingClientRect();
		button.closest('[data-lanehead]')?.dispatchEvent(
			new MouseEvent('contextmenu', {
				bubbles: true,
				cancelable: true,
				clientX: box.left,
				clientY: box.bottom
			})
		);
	}
	function setInstrument(id: string): void {
		if (readonly || lane.kind !== 'instrument') return;
		lane.instrument = id;
		void hearInstrument(activeLane);
	}
	// Gives a track another instrument. Its notes stay and play in the new sound.
	function setLaneInstrument(index: number, id: string): void {
		const item = lanes[index];
		if (readonly || item?.kind !== 'instrument' || item.instrument === id) return;
		item.instrument = id;
		void hearInstrument(index);
	}
	// Gives a drums track another kit. Its notes stay: a kit only chooses which drums show as rows
	// (and, for the electronic kit, how the main drums sound).
	function setLaneKit(index: number, id: string): void {
		const item = lanes[index];
		if (readonly || item?.kind !== 'drums' || (item.kit ?? 'all') === id) return;
		if (id === 'all') delete item.kit;
		else item.kit = id;
		void hearKit(index);
	}
	async function hearKit(index: number): Promise<void> {
		if (!(await loadEngine()) || !engine) return;
		await engine.tone.start();
		applyEffects();
		const first = kitOf(lanes[index]?.kit).drums[0];
		if (first) drumPlayers[index]?.player(first).start();
	}
	// Plays one note of a track, so a new instrument is heard as soon as it is picked
	async function hearInstrument(index: number): Promise<void> {
		if (!(await loadEngine()) || !engine) return;
		await engine.tone.start();
		applyEffects();
		const sampler = samplers[index];
		const octave = instrumentOf(lanes[index]?.instrument ?? '').octave;
		if (sampler?.loaded) sampler.triggerAttackRelease(scaleNotes(octave, scale)[2], '8n');
	}
	// The list of instruments for one track, at a place on the screen
	function openInstrumentPicker(index: number, x: number, y: number): void {
		const item = lanes[index];
		if (item?.kind === 'drums') {
			openOwnMenu(x, y, 'Drum kit', [
				{ heading: `Sounds for ${laneName(index)}` },
				...DRUM_KITS.map((kit): MenuEntry => ({
					label: kit.label,
					icon: (item.kit ?? 'all') === kit.id ? 'check' : undefined,
					action: () => setLaneKit(index, kit.id),
					off: readonly
				}))
			]);
			return;
		}
		if (item?.kind !== 'instrument') return;
		openOwnMenu(x, y, 'Instrument', [
			{ heading: `Instrument for ${laneName(index)}` },
			...INSTRUMENTS.map((one): MenuEntry => ({
				label: one.label,
				icon: item.instrument === one.id ? 'check' : undefined,
				action: () => setLaneInstrument(index, one.id),
				off: readonly
			}))
		]);
	}
	// The same list from the picture of the track, just under it
	function openInstrumentFrom(event: MouseEvent, index: number): void {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		openInstrumentPicker(index, box.left, box.bottom + 4);
	}
	function setLaneLevel(index: number, value: number): void {
		if (readonly) return;
		lanes[index].level = value;
	}

	// ---- the notes of a bar ----
	// The most notes a song can have is MAX_SONG_NOTES, so a saved song stays small
	const songNotes = $derived(
		lanes.reduce(
			(total, item) => total + item.clips.reduce((sum, one) => sum + one.notes.length, 0),
			0
		)
	);
	// Why the last change did not happen (shown by the bar editor)
	let notice = $state('');
	// Is there room to put `count` notes in a bar that now has `replacing` notes?
	function roomFor(count: number, replacing: number): boolean {
		if (songNotes - replacing + count <= MAX_SONG_NOTES) return true;
		notice = `A song can have up to ${MAX_SONG_NOTES} notes. This one has no room for ${count - replacing} more.`;
		return false;
	}
	// Puts a copy of some notes in a bar, in place of what was there. Drums and instruments cannot
	// swap notes (a drum number is not a pitch), so it only works between lanes of the same kind.
	function putNotes(laneIndex: number, bar: number, notes: SongNote[], drums: boolean): boolean {
		const target = lanes[laneIndex];
		if (readonly || !target || (target.kind === 'drums') !== drums) return false;
		notice = '';
		if (!roomFor(notes.length, barNotes(target, bar).length)) return false;
		return writeBar(laneIndex, bar, notes);
	}
	// Puts notes in a bar of a lane (the clip there is changed, or a clip of one bar is made)
	function writeBar(laneIndex: number, bar: number, notes: SongNote[]): boolean {
		if (setBarNotes(lanes[laneIndex], bar, copy(notes))) return true;
		notice = `A clip can have notes for up to ${MAX_CLIP_BARS} bars.`;
		return false;
	}
	// Puts new notes in what the grid is editing: the clip, or the bar where there is no clip yet
	function setEditNotes(notes: SongNote[]): boolean {
		if (readonly) return false;
		if (!editClip) return writeBar(activeLane, barNumber, notes);
		const inside = notes.filter((note) => note.step < editSteps);
		if (inside.length > MAX_CLIP_NOTES) {
			notice = `A clip can have up to ${MAX_CLIP_NOTES} notes.`;
			return false;
		}
		if (!roomFor(inside.length, editClip.notes.length)) return false;
		editClip.notes = copy(inside);
		return true;
	}
	// Takes every note out of a bar
	// The clip the bar being edited is in, and how far it can be made longer (up to the next clip or
	// the end of the song)
	const roomAfterClip = $derived(
		clipHere ? clipRoom(lane, clipHere, bars * STEPS) - clipHere.length : 0
	);
	function resizeClip(change: number): void {
		if (readonly || !clipHere) return;
		const length = clipHere.length + change * STEPS;
		if (length < STEPS || (change > 0 && roomAfterClip < change * STEPS)) return;
		notice = '';
		clipHere.length = length;
	}
	function toggleLoop(): void {
		if (readonly || !clipHere) return;
		notice = '';
		clipHere.loop = !clipHere.loop;
	}
	function emptyBar(laneIndex: number, bar: number): void {
		if (readonly || !lanes[laneIndex]) return;
		notice = '';
		writeBar(laneIndex, bar, []);
	}

	// ---- picking bars, copying and pasting them ----
	// A group of bars is a rectangle: some lanes and some bars. Click a bar to pick it, Shift and
	// click (or Shift and the arrow keys) to pick a rectangle from the first bar to this one.
	type Rect = { lane1: number; lane2: number; bar1: number; bar2: number };
	const rectOf = (a: { lane: number; bar: number }, b: { lane: number; bar: number }): Rect => ({
		lane1: Math.min(a.lane, b.lane),
		lane2: Math.max(a.lane, b.lane),
		bar1: Math.min(a.bar, b.bar),
		bar2: Math.max(a.bar, b.bar)
	});
	// Where a shift-click stretches from
	// svelte-ignore state_referenced_locally
	let anchor = $state({ lane: cursor.lane, bar: cursor.bar });
	let selection = $state<Rect>();
	// What is picked: the rectangle, or just the bar the cursor is on
	const picked = $derived<Rect>(selection ?? rectOf(cursor, cursor));
	const inPicked = (laneIndex: number, bar: number): boolean =>
		laneIndex >= picked.lane1 &&
		laneIndex <= picked.lane2 &&
		bar >= picked.bar1 &&
		bar <= picked.bar2;
	const pickedCount = $derived((picked.lane2 - picked.lane1 + 1) * (picked.bar2 - picked.bar1 + 1));
	const pickedBars = (rect: Rect): string =>
		`${rect.bar2 - rect.bar1 + 1} ${rect.bar2 === rect.bar1 ? 'bar' : 'bars'}${rect.lane2 > rect.lane1 ? ` in ${rect.lane2 - rect.lane1 + 1} tracks` : ''}`;

	// A copy of the notes of some bars: one list of bars for each lane, and whether each lane is drums
	type Grab = { drums: boolean[]; grid: SongNote[][][] };
	function grab(rect: Rect): Grab {
		const drums: boolean[] = [];
		const grid: SongNote[][][] = [];
		for (let laneIndex = rect.lane1; laneIndex <= rect.lane2; laneIndex += 1) {
			drums.push(lanes[laneIndex].kind === 'drums');
			grid.push(
				Array.from({ length: rect.bar2 - rect.bar1 + 1 }, (_, offset) =>
					barNotes(lanes[laneIndex], rect.bar1 + offset)
				)
			);
		}
		return { drums, grid };
	}
	const grabbedNotes = (value: Grab): number =>
		value.grid.reduce((sum, row) => sum + row.reduce((inner, cell) => inner + cell.length, 0), 0);
	// Puts a copy of some bars at a place, a lane for a lane (drums only go on drums, and tunes on
	// tunes), replacing what was there. What would run off the end of the song or the lanes is left
	// out. Gives back the rectangle that was filled, or undefined if nothing was.
	function putGrab(value: Grab, atLane: number, atBar: number): Rect | undefined {
		if (readonly) return undefined;
		notice = '';
		type Cell = { lane: number; bar: number; notes: SongNote[] };
		const cells: Cell[] = [];
		value.grid.forEach((row, laneOffset) => {
			const target = lanes[atLane + laneOffset];
			if (!target || (target.kind === 'drums') !== value.drums[laneOffset]) return;
			row.forEach((notes, barOffset) => {
				if (atBar + barOffset >= 0 && atBar + barOffset < bars)
					cells.push({ lane: atLane + laneOffset, bar: atBar + barOffset, notes });
			});
		});
		if (cells.length === 0) return undefined;
		const before = cells.reduce(
			(sum, cell) => sum + barNotes(lanes[cell.lane], cell.bar).length,
			0
		);
		const after = cells.reduce((sum, cell) => sum + cell.notes.length, 0);
		if (songNotes - before + after > MAX_SONG_NOTES) {
			notice = `A song can have up to ${MAX_SONG_NOTES} notes. This one has no room for ${songNotes - before + after - MAX_SONG_NOTES} more.`;
			return undefined;
		}
		for (const cell of cells) writeBar(cell.lane, cell.bar, cell.notes);
		return {
			lane1: Math.min(...cells.map((cell) => cell.lane)),
			lane2: Math.max(...cells.map((cell) => cell.lane)),
			bar1: Math.min(...cells.map((cell) => cell.bar)),
			bar2: Math.max(...cells.map((cell) => cell.bar))
		};
	}
	// What was last copied (it can be pasted anywhere the lanes fit)
	let clipboard = $state<Grab>();
	function copyBar(): void {
		const taken = grab(picked);
		if (grabbedNotes(taken) === 0) return;
		clipboard = taken;
	}
	function pasteBar(): void {
		if (!clipboard) return;
		const filled = putGrab(clipboard, picked.lane1, picked.bar1);
		if (filled) pickRect(filled);
	}
	const canPaste = $derived(
		Boolean(clipboard) &&
			clipboard !== undefined &&
			lanes[picked.lane1] !== undefined &&
			(lanes[picked.lane1].kind === 'drums') === clipboard.drums[0]
	);
	// Picks a rectangle (and puts the cursor and the grid on its first bar)
	function pickRect(rect: Rect): void {
		anchor = { lane: rect.lane1, bar: rect.bar1 };
		cursor = { lane: rect.lane1, bar: rect.bar1 };
		activeLane = rect.lane1;
		selection = rect.lane1 === rect.lane2 && rect.bar1 === rect.bar2 ? undefined : { ...rect };
		showNotes();
	}
	const hasPickedNotes = $derived(grabbedNotes(grab(picked)) > 0);
	// Takes every note out of every picked bar
	function emptyPicked(): void {
		if (readonly) return;
		for (let laneIndex = picked.lane1; laneIndex <= picked.lane2; laneIndex += 1)
			for (let bar = picked.bar1; bar <= picked.bar2; bar += 1) emptyBar(laneIndex, bar);
	}

	// ---- song parts: sections and chords ----
	// Makes a section of bars `from` to `to`. A section it lands on is cut back or taken over.
	function addSection(from: number, to: number, name?: string): void {
		if (readonly) return;
		const start = Math.max(0, Math.min(from, to));
		const end = Math.min(bars - 1, Math.max(from, to));
		const used = new Set(sections.map((one) => one.colour));
		const colour =
			[...Array(SECTION_COLOURS).keys()].find((one) => !used.has(one)) ??
			sections.length % SECTION_COLOURS;
		const kept = sections.flatMap((one) => {
			if (one.to < start || one.from > end) return [one];
			const parts: Section[] = [];
			if (one.from < start) parts.push({ ...one, to: start - 1 });
			if (one.to > end) parts.push({ ...one, from: end + 1 });
			return parts;
		});
		sections = cleanSections(
			[...kept, { name: name ?? `Part ${sections.length + 1}`, colour, from: start, to: end }],
			bars
		);
	}
	function renameSection(index: number, name: string): void {
		if (readonly || !sections[index]) return;
		sections[index].name = name.trim().slice(0, 20) || 'Part';
	}
	function recolourSection(index: number): void {
		if (readonly || !sections[index]) return;
		sections[index].colour = (sections[index].colour + 1) % SECTION_COLOURS;
	}
	function deleteSection(index: number): void {
		if (readonly) return;
		sections = sections.filter((_, one) => one !== index);
	}
	// Copies the bars (notes and chords) of one section so that they start at bar `at`, and makes
	// a section of the copy. If the copy would go past the end of the song nothing happens.
	function repeatSection(index: number, at: number): boolean {
		const one = sections[index];
		if (readonly || !one) return false;
		const length = one.to - one.from + 1;
		if (at < 0 || at + length > bars) {
			notice = 'That does not fit: the copy would go past the end of the song.';
			return false;
		}
		const taken = grab({ lane1: 0, lane2: lanes.length - 1, bar1: one.from, bar2: one.to });
		const chordsTaken = chords.slice(one.from, one.to + 1);
		if (!putGrab(taken, 0, at)) return false;
		for (let offset = 0; offset < length; offset += 1) chords[at + offset] = chordsTaken[offset];
		addSection(
			at,
			at + length - 1,
			`${one.name.replace(/ \d+$/, '')} ${sections.filter((other) => other.name.startsWith(one.name.replace(/ \d+$/, ''))).length + 1}`
		);
		select(0, at);
		return true;
	}
	// Adds a copy of a section just after it, making room for it (the bars after move along)
	function repeatSectionAfter(index: number): void {
		const one = sections[index];
		if (readonly || !one) return;
		const length = one.to - one.from + 1;
		if (bars + length > SONG_BARS_MAX) {
			notice = `That does not fit: a song can have up to ${SONG_BARS_MAX} bars.`;
			return;
		}
		for (let offset = 0; offset < length; offset += 1) insertBar(one.to + 1);
		repeatSection(index, one.to + 1);
	}
	function setChord(bar: number, text: string): void {
		if (readonly || bar < 0 || bar >= bars) return;
		chords[bar] = isChord(text) ? text : '';
	}
	// How a chord is put in a bar
	let stampHow = $state<StampId>('whole');
	// Puts the chord of a bar into a tune lane's bar, in place of what was there
	function stampChordAt(laneIndex: number, bar: number, how: StampId): boolean {
		const item = lanes[laneIndex];
		const text = chords[bar];
		if (readonly || !item || item.kind !== 'instrument' || !text) return false;
		const octave = Math.min(5, Math.max(2, instrumentOf(item.instrument ?? '').octave));
		const made = stampChord(text, octave, how).map((one) => ({
			...one,
			length: Math.min(one.length, 16 - one.step),
			velocity: defaultVelocity
		}));
		return putNotes(laneIndex, bar, made, false);
	}
	// Fills every picked tune bar from its chord
	function stampPicked(how: StampId): void {
		notice = '';
		let filled = 0;
		for (let laneIndex = picked.lane1; laneIndex <= picked.lane2; laneIndex += 1)
			for (let bar = picked.bar1; bar <= picked.bar2; bar += 1)
				if (stampChordAt(laneIndex, bar, how)) filled += 1;
		if (filled === 0 && !notice) notice = 'Pick a tune bar that has a chord first.';
		if (activeLane === picked.lane1) showNotes();
	}
	// Sets the chords of the picked bars from a pattern: the first four chords of the key, one a
	// bar, going round
	function suggestChords(): void {
		if (readonly) return;
		const names = chordsInKey(key);
		const order = [0, 5, 3, 4];
		for (let bar = picked.bar1; bar <= picked.bar2; bar += 1)
			chords[bar] = names[order[(bar - picked.bar1) % order.length]];
	}

	// ---- the timeline ----
	// How wide a bar and the lane names are, in pixels (the page scrolls the timeline to follow the
	// playing bar)
	const HEADER_PX = 192;
	// The bars are made to fill the width of the page until the zoom buttons are used
	let timelineWidth = $state(0);
	let autoFit = $state(true);
	let manualPx = $state(44);
	const barPx = $derived(
		autoFit && timelineWidth > 0
			? Math.max(ZOOM_MIN, Math.min(240, Math.floor((timelineWidth - HEADER_PX - 4) / bars)))
			: manualPx
	);
	function zoomBy(factor: number): void {
		manualPx = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(barPx * factor)));
		autoFit = false;
	}
	const stepPx = $derived(barPx / STEPS);
	// How coarse the clips' grid is: they snap to bars, beats or steps
	let snapId = $state<SnapId>('bar');
	const snapSteps = $derived(SNAPS.find((one) => one.id === snapId)?.steps ?? STEPS);
	// The extra tools (shown by the More button)
	let showMore = $state(false);
	function setBars(next: number): void {
		const wanted = Math.min(SONG_BARS_MAX, Math.max(1, next));
		if (readonly || wanted === bars) return;
		for (const item of lanes) fitLaneToBars(item, wanted);
		bars = wanted;
		chords = Array.from({ length: wanted }, (_, bar) => chords[bar] ?? '');
		sections = cleanSections(sections, wanted);
		cursor = { lane: cursor.lane, bar: Math.min(cursor.bar, wanted - 1) };
	}
	// Moves the cursor to a bar. With `extend` the bars from where the last pick began to this one
	// are picked.
	function select(laneIndex: number, bar: number, extend = false): void {
		cursor = { lane: laneIndex, bar };
		activeLane = laneIndex;
		if (extend) {
			const rect = rectOf(anchor, cursor);
			selection = rect.lane1 === rect.lane2 && rect.bar1 === rect.bar2 ? undefined : rect;
		} else {
			anchor = { lane: laneIndex, bar };
			selection = undefined;
		}
		showNotes();
	}
	// Copies the picked bars into the bars just after them (the same number of bars), and picks the
	// copies, so pressing it again carries on along the song
	// ---- the loop browser ----
	// Ready-made pieces (drums, bass, chords, tunes) that fit together. Press one, or drag it onto a
	// lane, and it goes on a lane as a clip that repeats to the end of the song.
	let showLoops = $state(true);
	// A wide screen puts the Loops list beside the timeline with a bar to drag (paneforge)
	let wideScreen = $state(false);
	$effect(() => {
		const query = window.matchMedia('(min-width: 1024px)');
		wideScreen = query.matches;
		const change = (): void => {
			wideScreen = query.matches;
		};
		query.addEventListener('change', change);
		return () => query.removeEventListener('change', change);
	});
	let loopCategory = $state<LoopCategory>('drums');
	const shownLoops = $derived(LOOPS.filter((one) => one.category === loopCategory));
	let loopNotice = $state('');
	// Where a loop that is being dragged would land, to show it
	let loopOver = $state<{ lane: number; bar: number }>();
	let draggedLoop: Loop | undefined;

	// Plays the song from `bar` for a few bars, so a loop that was just added is heard
	async function peek(bar: number, count: number): Promise<void> {
		if (playing || loading) return;
		startBar = bar;
		await play();
		if (playing) auditionTimer = setTimeout(stop, count * 4 * (60 / tempo) * 1000);
	}
	// Adds a loop on `onLane` (or the first lane with room) from `atBar` to the end of the song
	function addLoop(loop: Loop, onLane?: number, atBar = barNumber): void {
		if (readonly) return;
		loopNotice = '';
		let index = onLane ?? laneFor(lanes, loop);
		if (index !== undefined && (lanes[index]?.kind === 'drums') !== (loop.category === 'drums')) {
			loopNotice =
				loop.category === 'drums'
					? 'Drums go on a drums track.'
					: 'That sound goes on an instrument track, not the drums.';
			return;
		}
		if (index === undefined) {
			if (instrumentLanes >= MAX_INSTRUMENT_LANES) {
				loopNotice =
					'Every instrument track is in use. Drag the loop onto a track to put it in place of what is there.';
				return;
			}
			lanes.push(blankLane('instrument', loop.instrument));
			index = lanes.length - 1;
		}
		if (songNotes + loop.notes.length > MAX_SONG_NOTES) {
			loopNotice = 'The song has too many notes to add this.';
			return;
		}
		const target = lanes[index];
		if (target.kind === 'instrument' && loop.instrument && target.clips.length === 0)
			target.instrument = loop.instrument;
		if (!addLoopToLane(target, loop, atBar, bars)) return;
		select(index, atBar);
		void peek(atBar, 2);
	}
	// The bar of a lane that a pointer is over
	function barAt(event: DragEvent): number {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		return Math.max(0, Math.min(bars - 1, Math.floor((event.clientX - box.left) / barPx)));
	}
	function loopHover(event: DragEvent, laneIndex: number): void {
		if (!draggedLoop || readonly) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
		const bar = barAt(event);
		if (loopOver?.lane !== laneIndex || loopOver.bar !== bar) loopOver = { lane: laneIndex, bar };
	}
	function loopDrop(event: DragEvent, laneIndex: number): void {
		event.preventDefault();
		const loop = draggedLoop;
		const bar = barAt(event);
		draggedLoop = undefined;
		loopOver = undefined;
		if (loop && !readonly) addLoop(loop, laneIndex, bar);
	}

	// Where the song is, for the clock in the transport bar: the bar and the minutes and seconds
	const clock = $derived.by(() => {
		const bar = playing && playingBar >= 0 ? playingBar : startAt;
		const column = playing && current >= 0 ? current : 0;
		const seconds = ((bar * STEPS + column) * 60) / tempo / 4;
		return {
			bar: bar + 1,
			beat: Math.floor(column / 4) + 1,
			time: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
		};
	});

	function renameClip(text: string): void {
		if (readonly || !clipHere) return;
		const name = cleanClipName(text);
		if (name) clipHere.name = name;
		else delete clipHere.name;
	}

	function copyToNext(): void {
		const taken = grab(picked);
		if (grabbedNotes(taken) === 0) return;
		const filled = putGrab(taken, picked.lane1, picked.bar2 + 1);
		if (filled) pickRect(filled);
	}
	// Copies the bar before a bar into it (for an empty bar)
	function copyFromBefore(laneIndex: number, bar: number): void {
		const item = lanes[laneIndex];
		if (!item || bar < 1) return;
		putNotes(laneIndex, bar, barNotes(item, bar - 1), item.kind === 'drums');
	}
	// The loop region (the bar tools and the right-click menu both use these)
	function loopFromBar(bar: number): void {
		loopFrom = bar;
		loopTo = Math.max(bar, region?.end ?? bar);
	}
	function loopToBar(bar: number): void {
		loopTo = bar;
		loopFrom = Math.min(bar, region?.start ?? bar);
	}
	const loopFromHere = (): void => loopFromBar(cursor.bar);
	const loopToHere = (): void => loopToBar(cursor.bar);

	// Adds an empty bar before bar `at` in every lane (the bars after it move along), or takes bar
	// `at` out of every lane (the bars after it move back). The loop region is cleared, because its
	// bars would no longer be the same bars.
	function insertBar(at: number): void {
		if (readonly || bars >= SONG_BARS_MAX) return;
		selection = undefined;
		for (const item of lanes) insertBarInLane(item, at);
		bars += 1;
		chords = [...chords.slice(0, at), '', ...chords.slice(at)];
		// A section that the new bar lands inside gets longer; later ones move along
		sections = sections.map((one) =>
			at <= one.from
				? { ...one, from: one.from + 1, to: one.to + 1 }
				: at <= one.to
					? { ...one, to: one.to + 1 }
					: one
		);
		loopFrom = undefined;
		loopTo = undefined;
		cursor = { lane: cursor.lane, bar: Math.min(at, bars - 1) };
	}
	function deleteBar(at: number): void {
		if (readonly || bars <= 1) return;
		selection = undefined;
		for (const item of lanes) deleteBarInLane(item, at);
		bars -= 1;
		chords = chords.filter((_, bar) => bar !== at);
		// A section that loses its only bar goes; the others close up
		sections = sections.flatMap((one) => {
			if (at < one.from) return [{ ...one, from: one.from - 1, to: one.to - 1 }];
			if (at > one.to) return [one];
			return one.from === one.to ? [] : [{ ...one, to: one.to - 1 }];
		});
		loopFrom = undefined;
		loopTo = undefined;
		cursor = { lane: cursor.lane, bar: Math.min(cursor.bar, bars - 1) };
	}
	// Takes every note out of a lane
	function emptyLane(index: number): void {
		if (readonly || !lanes[index]) return;
		lanes[index].clips = [];
	}

	// ---- asking before something big, and clearing ----
	// A question in the page itself (not the browser's box) before something that is hard to see
	// coming. Everything is also undoable with Ctrl+Z.
	let ask = $state<
		{ title: string; text: string; yes: string; danger?: boolean; run: () => void } | undefined
	>(undefined);
	// Takes every note, section and chord name out of the song. The tracks stay.
	function clearSong(): void {
		if (readonly) return;
		for (const item of lanes) item.clips = [];
		sections = [];
		chords = chords.map(() => '');
		selection = undefined;
		loopFrom = undefined;
		loopTo = undefined;
	}
	function askClearSong(): void {
		if (readonly) return;
		if (songNotes === 0 && sections.length === 0 && chords.every((one) => one === '')) {
			notice = 'The song is already empty.';
			return;
		}
		ask = {
			title: 'Clear the whole song?',
			text: `This takes out every note in every track${sections.length > 0 ? ', the song sections' : ''} and the chord names. The tracks stay. You can undo it with Ctrl+Z.`,
			yes: 'Clear the song',
			danger: true,
			run: clearSong
		};
	}
	// Plays from a bar (starts the song if it is not playing)
	function playHere(bar: number): void {
		startBar = bar;
		stop();
		void play();
	}

	// ---- changing a whole bar (reverse, flip, move) ----
	// Each change has a long name (the right-click menu), a short one (the buttons under the
	// timeline), a tip and whether it only makes sense for a tune (not for drums)
	const CHANGES: {
		change: ClipChange;
		label: string;
		short: string;
		help: string;
		icon?: IconName;
		tune: boolean;
	}[] = [
		{
			change: 'reverse',
			label: 'Reverse',
			short: 'Reverse',
			help: 'Plays the bar backwards.',
			icon: 'arrow-left-right',
			tune: false
		},
		{
			change: 'flip',
			label: 'Flip upside down',
			short: 'Flip',
			help: 'Turns the tune upside down: the highest note becomes the lowest, and the other way round.',
			tune: true
		},
		{
			change: 'up',
			label: 'Up a note',
			short: 'Up',
			help: 'Moves every note up by one note.',
			icon: 'arrow-up',
			tune: true
		},
		{
			change: 'down',
			label: 'Down a note',
			short: 'Down',
			help: 'Moves every note down by one note.',
			icon: 'arrow-down',
			tune: true
		},
		{
			change: 'octave-up',
			label: 'Up an octave',
			short: 'Octave up',
			help: 'Moves every note up by an octave (eight white notes).',
			tune: true
		},
		{
			change: 'octave-down',
			label: 'Down an octave',
			short: 'Octave down',
			help: 'Moves every note down by an octave (eight white notes).',
			tune: true
		},
		{
			change: 'earlier',
			label: 'Earlier',
			short: 'Earlier',
			help: 'Moves every note one step earlier. A note at the start goes round to the end.',
			icon: 'arrow-left',
			tune: false
		},
		{
			change: 'later',
			label: 'Later',
			short: 'Later',
			help: 'Moves every note one step later. A note at the end goes round to the start.',
			icon: 'arrow-right',
			tune: false
		}
	];
	// Changes every picked bar (a tune change skips the drums). The bars that are not picked are not
	// touched.
	function changePicked(change: ClipChange): void {
		notice = '';
		for (let laneIndex = picked.lane1; laneIndex <= picked.lane2; laneIndex += 1)
			for (let bar = picked.bar1; bar <= picked.bar2; bar += 1) {
				if (lanes[laneIndex].kind === 'drums' && CHANGES.find((one) => one.change === change)?.tune)
					continue;
				changeBar(laneIndex, bar, change);
			}
	}
	// Changes the notes of one bar only. The other bars are not touched.
	function changeBar(laneIndex: number, bar: number, change: ClipChange): void {
		notice = '';
		const item = lanes[laneIndex];
		const notes = item ? barNotes(item, bar) : [];
		if (readonly || !item || notes.length === 0) return;
		const next = changeNotes(notes, change, item.kind === 'drums');
		if (!next) {
			notice = 'Some notes are already as high or as low as they can go.';
			return;
		}
		writeBar(laneIndex, bar, next);
		if (laneIndex === activeLane && bar === barNumber) showNotes();
	}

	// The right-click menu of the timeline. It works on the bar the cursor is on (a right-click picks
	// the bar first). Everything in it is also a button or a key, and the menu opens from the keyboard
	// with the Menu key or Shift and F10.
	const barMenu = $derived.by((): MenuEntry[] => {
		const laneIndex = cursor.lane;
		const bar = cursor.bar;
		const item = lanes[laneIndex];
		if (!item) return [];
		const empty = !hasPickedNotes;
		const many = pickedCount > 1;
		const entries: MenuEntry[] = [
			{
				label: many ? `Copy these ${pickedBars(picked)}` : 'Copy this bar',
				icon: 'copy',
				key: 'Ctrl+C',
				action: copyBar,
				off: empty
			},
			{
				label: 'Paste here',
				icon: 'clipboard-paste',
				key: 'Ctrl+V',
				action: pasteBar,
				off: readonly || !canPaste
			},
			{
				label: many ? 'Copy them into the bars after' : 'Copy into the next bar',
				icon: 'copy-plus',
				action: copyToNext,
				off: readonly || empty || picked.bar2 + 1 >= bars
			}
		];
		if (!many && barNotes(item, bar).length === 0 && bar > 0)
			entries.push({
				label: 'Copy the bar before here',
				icon: 'copy-plus',
				action: () => copyFromBefore(laneIndex, bar),
				off: readonly || !barHasNotes(item, bar - 1)
			});
		entries.push({
			label: many ? 'Empty these bars' : 'Empty this bar',
			icon: 'x',
			key: 'Delete',
			action: emptyPicked,
			off: readonly || empty
		});
		entries.push(
			{
				label: 'Clear this track',
				icon: 'x',
				action: () => emptyLane(laneIndex),
				off: readonly || item.clips.length === 0
			},
			{
				label: 'Clear the whole song…',
				icon: 'trash-2',
				danger: true,
				action: askClearSong,
				off: readonly || songNotes === 0
			}
		);
		if (!empty) {
			entries.push('separator', { heading: many ? 'Change these bars' : 'Change this bar' });
			for (const change of CHANGES) {
				if (change.tune && item.kind === 'drums' && !many) continue;
				entries.push({
					label: change.label,
					icon: change.icon,
					action: () => changePicked(change.change),
					off: readonly
				});
			}
		}
		entries.push(
			'separator',
			{ heading: 'Song sections' },
			{
				label: many ? 'Make a section of these bars' : 'Make a section of this bar',
				icon: 'zoom-in',
				action: () => addSection(picked.bar1, picked.bar2),
				off: readonly || sections.length >= MAX_SECTIONS
			}
		);
		if (item.kind === 'instrument')
			entries.push({
				label: 'Fill from the chords',
				icon: 'plus',
				action: () => stampPicked(stampHow),
				off: readonly || chords.slice(picked.bar1, picked.bar2 + 1).every((one) => one === '')
			});
		entries.push(
			'separator',
			{ heading: 'Loop' },
			{ label: 'Loop from here', action: loopFromHere },
			{ label: 'Loop to here', action: loopToHere },
			{ label: 'Play from here', icon: 'play', key: 'Space', action: () => playHere(bar) }
		);
		return entries;
	});

	// What the timeline's right-click menu is for: a bar, a lane's name, or a bar number. It is set
	// when the pointer goes down or the menu is asked for (also by the keyboard or a long press).
	type MenuTarget =
		{ kind: 'bar' } | { kind: 'lane'; lane: number } | { kind: 'ruler'; bar: number };
	let menuTarget = $state<MenuTarget>({ kind: 'bar' });
	// Finds what is under the pointer. Gives back false for the parts that keep the browser's own
	// menu (the sliders and buttons of a lane, the space between).
	function aim(event: Event): boolean {
		const under = event.target;
		if (!(under instanceof Element)) return false;
		const barElement = under.closest<HTMLElement>('[data-bar]');
		if (barElement) {
			const laneIndex = Number(barElement.dataset.lane);
			const bar = Number(barElement.dataset.bar);
			// A right-click inside the picked bars keeps them picked
			if (inPicked(laneIndex, bar) && selection !== undefined) {
				cursor = { lane: laneIndex, bar };
				activeLane = laneIndex;
			} else select(laneIndex, bar);
			menuTarget = { kind: 'bar' };
			return true;
		}
		const head = under.closest<HTMLElement>('[data-lanehead]');
		if (head && !under.closest('input')) {
			menuTarget = { kind: 'lane', lane: Number(head.dataset.lanehead) };
			return true;
		}
		const ruler = under.closest<HTMLElement>('[data-ruler]');
		if (ruler) {
			menuTarget = { kind: 'ruler', bar: Number(ruler.dataset.ruler) };
			return true;
		}
		return false;
	}
	// The menu of a lane's name
	const laneMenu = $derived.by((): MenuEntry[] => {
		if (menuTarget.kind !== 'lane') return [];
		const index = menuTarget.lane;
		const item = lanes[index];
		if (!item) return [];
		return [
			{ label: 'Edit this track', action: () => select(index, barNumber) },
			{
				// The menu closes first and gives focus back, so the box opens a moment later
				label: 'Rename',
				action: () => setTimeout(() => (renamingLane = index), 60),
				off: readonly
			},
			{
				label: item.kind === 'drums' ? 'Change drum kit…' : 'Change instrument…',
				action: () => {
					const box = document
						.querySelector<HTMLElement>(`[data-lanehead="${index}"]`)
						?.getBoundingClientRect();
					setTimeout(
						() => openInstrumentPicker(index, box?.left ?? 40, (box?.bottom ?? 40) + 4),
						60
					);
				},
				off: readonly
			},
			{
				label: 'Duplicate',
				action: () => duplicateLane(index),
				off: readonly || item.kind !== 'instrument' || instrumentLanes >= MAX_INSTRUMENT_LANES
			},
			{
				label: 'Move up',
				icon: 'arrow-up',
				action: () => moveLane(index, index - 1),
				off: readonly || !canMoveLane(index, index - 1)
			},
			{
				label: 'Move down',
				icon: 'arrow-down',
				action: () => moveLane(index, index + 1),
				off: readonly || !canMoveLane(index, index + 1)
			},
			{
				label: muted[index] ? 'Unmute' : 'Mute',
				action: () => (muted[index] = !muted[index])
			},
			{
				label: soloed[index] ? 'Stop playing it alone' : 'Play it alone (solo)',
				action: () => (soloed[index] = !soloed[index])
			},
			'separator',
			{
				label: 'Clear this track',
				icon: 'x',
				action: () => emptyLane(index),
				off: readonly || item.clips.length === 0
			},
			{
				label: 'Clear the whole song…',
				icon: 'trash-2',
				danger: true,
				action: askClearSong,
				off: readonly || songNotes === 0
			},
			{
				label:
					item.kind === 'instrument'
						? instrumentLanes <= 1
							? 'Remove this track (a song needs one tune track)'
							: 'Remove this track'
						: drumLanes <= 1
							? 'Remove this track (a song needs one drums track)'
							: 'Remove this track',
				icon: 'trash-2',
				danger: true,
				action: () => removeLane(index),
				off: readonly || (item.kind === 'instrument' ? instrumentLanes <= 1 : drumLanes <= 1)
			}
		];
	});
	// The menu of a bar number
	const rulerMenu = $derived.by((): MenuEntry[] => {
		if (menuTarget.kind !== 'ruler') return [];
		const bar = menuTarget.bar;
		return [
			{ heading: `Bar ${bar + 1}` },
			{
				label: 'Loop just this bar',
				action: () => {
					loopFrom = bar;
					loopTo = bar;
				}
			},
			{ label: 'Loop from here', action: () => loopFromBar(bar) },
			{ label: 'Loop to here', action: () => loopToBar(bar) },
			{ label: 'Play from here', icon: 'play', key: 'Space', action: () => playHere(bar) },
			{
				label: 'Play the whole song',
				action: clearLoop,
				off: !region
			},
			'separator',
			{
				label: 'Add an empty bar before this one',
				icon: 'plus',
				action: () => insertBar(bar),
				off: readonly || bars >= SONG_BARS_MAX
			},
			{
				label: 'Delete this bar from every track',
				icon: 'trash-2',
				danger: true,
				action: () => deleteBar(bar),
				off: readonly || bars <= 1
			},
			{
				label: 'Clear the whole song…',
				icon: 'trash-2',
				danger: true,
				action: askClearSong,
				off: readonly || songNotes === 0
			}
		];
	});
	// The menu for everywhere else in the tool, where nothing more exact is under the pointer
	function toolMenu(): MenuEntry[] {
		return [
			{
				label: playing ? 'Stop' : 'Play',
				icon: playing ? 'square' : 'play',
				key: 'Space',
				action: togglePlay,
				off: loading
			},
			'separator',
			{
				label: 'Undo',
				icon: 'undo-2',
				key: 'Ctrl+Z',
				action: undo,
				off: history.undoCount === 0
			},
			{
				label: 'Redo',
				icon: 'redo-2',
				key: 'Ctrl+Y',
				action: redo,
				off: history.redoCount === 0
			},
			'separator',
			{
				label: 'Add a tune track',
				icon: 'plus',
				action: addLane,
				off: readonly || instrumentLanes >= MAX_INSTRUMENT_LANES
			},
			{
				label: 'Add a drums track',
				icon: 'plus',
				action: () => addDrumLane('drums'),
				off: readonly || drumLanes >= MAX_DRUM_LANES
			},
			{ label: 'Bring in a MIDI file…', action: () => fileInput?.click(), off: readonly },
			{
				label: 'Clear the whole song…',
				icon: 'trash-2',
				danger: true,
				action: askClearSong,
				off: readonly || songNotes === 0
			},
			'separator',
			{
				label: knobTips.on ? 'Turn the tips off' : 'Turn the tips on',
				action: () => knobTips.set(!knobTips.on)
			},
			{ label: 'Show me around', action: () => (tour = 0) }
		];
	}
	const timelineMenu = $derived(
		menuTarget.kind === 'lane' ? laneMenu : menuTarget.kind === 'ruler' ? rulerMenu : barMenu
	);

	// ---- dragging bars and lanes ----
	// Press on a bar to open it in the grid. Drag it (or the group that is picked) to other bars to
	// copy it there: a picture of it follows the pointer, the bars it would land on light up, and it
	// springs back if it cannot go there. Hold Alt to move it instead of copying. Shift and click
	// picks a group of bars. Touch screens use the buttons and the menu (dragging there scrolls).
	// Right-click opens the bar's menu (the same things as the bar tools).
	type Drag = {
		rect: Rect;
		// The bar that was pressed, so a group lands with that bar under the pointer
		grab: { lane: number; bar: number };
		over?: { lane: number; bar: number };
		startX: number;
		startY: number;
		x: number;
		y: number;
		move: boolean;
		moved: boolean;
		// Set when a whole section is being dragged (the number of the section)
		section?: number;
	};
	let drag = $state<Drag>();
	// Starts dragging a section by its grip: dropping it on a bar copies its bars (all lanes and its
	// chords) there and makes a section of the copy
	function sectionDown(event: PointerEvent, index: number): void {
		const part = sections[index];
		if (event.button !== 0 || readonly || !part || event.pointerType === 'touch') return;
		drag = {
			rect: { lane1: 0, lane2: lanes.length - 1, bar1: part.from, bar2: part.to },
			grab: { lane: 0, bar: part.from },
			startX: event.clientX,
			startY: event.clientY,
			x: event.clientX,
			y: event.clientY,
			move: false,
			moved: false,
			section: index
		};
	}
	let ghostElement = $state<HTMLElement>();
	// The picture that flies back or lands when a drag ends
	let ghost = $state<{ x: number; y: number; text: string; colour: string }>();
	function barDown(event: PointerEvent, laneIndex: number, bar: number): void {
		// A right-click only picks the bar (the right-click menu then works on it), unless it is in
		// the group that is already picked
		if (event.button === 2) {
			if (!inPicked(laneIndex, bar)) select(laneIndex, bar);
			else {
				cursor = { lane: laneIndex, bar };
				activeLane = laneIndex;
			}
			return;
		}
		if (event.button !== 0) return;
		if (event.shiftKey) {
			select(laneIndex, bar, true);
			return;
		}
		const inGroup = selection !== undefined && inPicked(laneIndex, bar);
		const rect = inGroup ? picked : rectOf({ lane: laneIndex, bar }, { lane: laneIndex, bar });
		if (!inGroup) select(laneIndex, bar);
		else {
			cursor = { lane: laneIndex, bar };
			activeLane = laneIndex;
		}
		if (readonly || event.pointerType === 'touch' || grabbedNotes(grab(rect)) === 0) return;
		drag = {
			rect,
			grab: { lane: laneIndex, bar },
			startX: event.clientX,
			startY: event.clientY,
			x: event.clientX,
			y: event.clientY,
			move: event.altKey,
			moved: false
		};
	}
	// The bar under the pointer, found from the page
	function barUnder(event: PointerEvent): { lane: number; bar: number } | undefined {
		const found = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-bar]');
		if (!(found instanceof HTMLElement)) return undefined;
		return { lane: Number(found.dataset.lane), bar: Number(found.dataset.bar) };
	}
	// Where the dragged group would land: its first lane and bar
	const dropAt = $derived.by(() => {
		if (!drag?.moved || !drag.over) return undefined;
		if (drag.section !== undefined) return { lane: 0, bar: drag.over.bar };
		return {
			lane: drag.over.lane - (drag.grab.lane - drag.rect.lane1),
			bar: drag.over.bar - (drag.grab.bar - drag.rect.bar1)
		};
	});
	// Is this bar one the dragged group would land on (and can it)?
	function dropState(laneIndex: number, bar: number): 'ok' | 'no' | undefined {
		if (!drag || !dropAt) return undefined;
		const laneOffset = laneIndex - dropAt.lane;
		const barOffset = bar - dropAt.bar;
		const height = drag.rect.lane2 - drag.rect.lane1 + 1;
		const width = drag.rect.bar2 - drag.rect.bar1 + 1;
		if (laneOffset < 0 || laneOffset >= height || barOffset < 0 || barOffset >= width)
			return undefined;
		const from = lanes[drag.rect.lane1 + laneOffset];
		return from && lanes[laneIndex].kind === from.kind ? 'ok' : 'no';
	}
	// Is this bar part of what is being dragged?
	const isDragged = (laneIndex: number, bar: number): boolean =>
		Boolean(drag?.moved) &&
		laneIndex >= drag!.rect.lane1 &&
		laneIndex <= drag!.rect.lane2 &&
		bar >= drag!.rect.bar1 &&
		bar <= drag!.rect.bar2;
	const dragText = $derived(
		drag
			? drag.section !== undefined
				? (sections[drag.section]?.name ?? 'Part')
				: `${pickedBars(drag.rect)}${drag.move ? ' (moving)' : ''}`
			: ''
	);

	// Sets the lane drag going (a lane's grip), and its pointer
	type LaneDrag = { from: number; over: number; x: number; y: number };
	let laneDrag = $state<LaneDrag>();
	function gripDown(event: PointerEvent, index: number): void {
		if (event.button !== 0 || readonly) return;
		laneDrag = { from: index, over: index, x: event.clientX, y: event.clientY };
	}
	// Can a lane go here? Drums lanes stay first, and tunes stay after them
	const canMoveLane = (from: number, to: number): boolean =>
		from !== to && lanes[from]?.kind === lanes[to]?.kind;
	// Moves a lane to another place in the list, with its sounds, mute and solo
	function moveLane(from: number, to: number): void {
		if (readonly || !canMoveLane(from, to)) return;
		const order = lanes.map((_, index) => index);
		order.splice(to, 0, ...order.splice(from, 1));
		lanes = order.map((index) => lanes[index]);
		for (const list of [drumPlayers, samplers, meters, samplerFor] as unknown[][])
			if (list.length === order.length) list.splice(to, 0, ...list.splice(from, 1));
		const remap = (record: Record<number, boolean>): Record<number, boolean> =>
			Object.fromEntries(order.map((was, now) => [now, Boolean(record[was])]));
		muted = remap(muted);
		soloed = remap(soloed);
		drumMuted = {};
		select(to, cursor.bar);
	}
	// Plays a short spring from where a picture is to where it should go, then lets go of it
	async function flyGhost(toX: number, toY: number, landing: boolean): Promise<void> {
		const element = ghostElement;
		if (!element || !motion.allowed('screens')) {
			ghost = undefined;
			return;
		}
		try {
			const { animate } = await loadMotion();
			await animate(
				element,
				{ x: toX, y: toY, scale: landing ? 0.7 : 1, opacity: landing ? 0 : 0.2 },
				landing ? { duration: 0.18 } : SPRING
			);
		} finally {
			ghost = undefined;
		}
	}
	// ---- moving and stretching clips on the timeline ----
	// A clip is moved by its top edge (hold Alt to copy it) and stretched by its right edge. The clip
	// itself does not change until the pointer is let go: until then its new place is only shown.
	type ClipDrag = {
		lane: number;
		clip: Clip;
		mode: 'move' | 'size';
		startX: number;
		start: number;
		length: number;
		// Where it would land now
		toLane: number;
		toStart: number;
		toLength: number;
		copy: boolean;
		moved: boolean;
	};
	let clipDrag = $state<ClipDrag>();
	function clipDown(
		event: PointerEvent,
		laneIndex: number,
		clip: Clip,
		mode: 'move' | 'size'
	): void {
		if (event.button !== 0) return;
		// The bar under the pointer becomes the bar being edited, so the clip is the one in the editor
		const layer = (event.currentTarget as HTMLElement).closest('[data-cliplayer]');
		const left = layer?.getBoundingClientRect().left ?? 0;
		const at = Math.max(0, Math.min(bars - 1, Math.floor((event.clientX - left) / barPx)));
		select(
			laneIndex,
			Math.max(
				Math.floor(clip.start / STEPS),
				Math.min(at, Math.floor((clipEnd(clip) - 1) / STEPS))
			)
		);
		if (readonly || event.pointerType === 'touch') return;
		clipDrag = {
			lane: laneIndex,
			clip,
			mode,
			startX: event.clientX,
			start: clip.start,
			length: clip.length,
			toLane: laneIndex,
			toStart: clip.start,
			toLength: clip.length,
			copy: event.altKey,
			moved: false
		};
	}
	function clipMove(event: PointerEvent, drag: ClipDrag): void {
		const dx = (event.clientX - drag.startX) / stepPx;
		if (!drag.moved && Math.abs(event.clientX - drag.startX) < 4) return;
		drag.moved = true;
		if (drag.mode === 'size') {
			const room = clipRoom(lanes[drag.lane], drag.clip, bars * STEPS);
			const end = snapStep(drag.start + drag.length + dx, snapSteps);
			drag.toLength = Math.max(1, Math.min(room, Math.max(snapSteps, end - drag.start)));
			return;
		}
		drag.copy = event.altKey;
		const over = barUnder(event);
		if (over && lanes[over.lane]?.kind === lanes[drag.lane].kind) drag.toLane = over.lane;
		drag.toStart = Math.max(
			0,
			Math.min(bars * STEPS - drag.length, snapStep(drag.start + dx, snapSteps))
		);
	}
	function clipUp(drag: ClipDrag): void {
		if (!drag.moved) return;
		notice = '';
		if (drag.mode === 'size') {
			resizeClipTo(lanes[drag.lane], drag.clip, drag.toLength, bars * STEPS);
			return;
		}
		if (drag.copy && !roomFor(drag.clip.notes.length, 0)) return;
		if (
			moveClip(
				lanes[drag.lane],
				drag.clip,
				lanes[drag.toLane],
				drag.toStart,
				bars * STEPS,
				drag.copy
			)
		)
			select(drag.toLane, Math.floor(drag.toStart / STEPS));
	}
	// The buttons for the clip being edited (for the keyboard and phones)
	function nudgeClip(direction: number): void {
		const clip = clipHere;
		if (readonly || !clip) return;
		notice = '';
		moveClip(lane, clip, lane, clip.start + direction * snapSteps, bars * STEPS, false);
	}
	function duplicateClip(): void {
		const clip = clipHere;
		if (readonly || !clip) return;
		notice = '';
		if (!roomFor(clip.notes.length, 0)) return;
		if (!moveClip(lane, clip, lane, clipEnd(clip), bars * STEPS, true))
			notice = 'There is no room after this clip for a copy.';
	}
	function removeClip(): void {
		const clip = clipHere;
		if (readonly || !clip) return;
		notice = '';
		lane.clips.splice(lane.clips.indexOf(clip), 1);
	}
	// Where a split would be: the playing step while the song plays, otherwise the start of the bar
	// being edited, or the end of it if the clip starts there
	const splitAt = $derived.by((): number | undefined => {
		const clip = clipHere;
		if (!clip) return undefined;
		const wanted = [
			current >= 0 ? snapStep(playingBar * STEPS + current, snapSteps) : -1,
			barNumber * STEPS,
			(barNumber + 1) * STEPS
		];
		return wanted.find((at) => at > clip.start && at < clipEnd(clip));
	});
	function splitHere(): void {
		const clip = clipHere;
		const at = splitAt;
		if (readonly || !clip || at === undefined) return;
		notice = '';
		splitClip(lane, clip, at);
	}
	function changeNoteBars(change: number): void {
		const clip = clipHere;
		if (readonly || !clip) return;
		notice = '';
		if (!setNoteBars(clip, clip.bars + change))
			notice = `A clip's notes can cover 1 to ${MAX_CLIP_BARS} bars.`;
	}
	// Opens the clip in the editor under the timeline: the page scrolls to it
	async function openEditor(laneIndex: number, bar: number): Promise<void> {
		select(laneIndex, bar);
		editing = true;
		await tick();
		document.querySelector('[data-editor]')?.scrollIntoView({
			behavior: motion.allowed('screens') ? 'smooth' : 'auto',
			block: 'nearest'
		});
	}
	function pointerMove(event: PointerEvent): void {
		if (clipDrag) {
			if (event.buttons === 1) clipMove(event, clipDrag);
			return;
		}
		if (rulerDrag) {
			const over = document
				.elementFromPoint(event.clientX, event.clientY)
				?.closest<HTMLElement>('[data-ruler]');
			if (over) {
				loopTo = Number(over.dataset.ruler);
				if (loopTo !== rulerFrom) rulerMoved = true;
			}
			return;
		}
		if (laneDrag) {
			laneDrag.x = event.clientX;
			laneDrag.y = event.clientY;
			const over = document
				.elementFromPoint(event.clientX, event.clientY)
				?.closest<HTMLElement>('[data-lanehead]');
			if (over) laneDrag.over = Number(over.dataset.lanehead);
			return;
		}
		if (!drag || event.buttons !== 1) return;
		drag.x = event.clientX;
		drag.y = event.clientY;
		if (!drag.moved && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 6)
			drag.moved = true;
		drag.move = event.altKey;
		const over = barUnder(event);
		if (over) drag.over = over;
	}
	function pointerUp(): void {
		rulerUp();
		paint = undefined;
		if (clipDrag) {
			const done = clipDrag;
			clipDrag = undefined;
			clipUp(done);
			return;
		}
		if (laneDrag) {
			const done = laneDrag;
			laneDrag = undefined;
			moveLane(done.from, done.over);
			return;
		}
		const done = drag;
		drag = undefined;
		if (!done?.moved) return;
		if (done.section !== undefined) {
			const at = done.over?.bar;
			const text = sections[done.section]?.name ?? 'Part';
			const landed =
				at === undefined
					? null
					: document.querySelector<HTMLElement>(`[data-lane="0"][data-bar="${at}"]`);
			const worked = at !== undefined && at !== done.rect.bar1 && repeatSection(done.section, at);
			ghost = {
				x: done.x,
				y: done.y,
				text,
				colour: laneColour(sections[done.section]?.colour ?? 0)
			};
			const box = landed?.getBoundingClientRect();
			if (worked && box)
				void flyGhost(box.left + box.width / 2 - done.x, box.top + box.height / 2 - done.y, true);
			else void flyGhost(done.startX - done.x, done.startY - done.y, false);
			return;
		}
		const colour = laneColour(done.rect.lane1);
		const text = `${pickedBars(done.rect)}${done.move ? ' (moving)' : ''}`;
		const target = done.over
			? {
					lane: done.over.lane - (done.grab.lane - done.rect.lane1),
					bar: done.over.bar - (done.grab.bar - done.rect.bar1)
				}
			: undefined;
		const taken = grab(done.rect);
		const sameSpot = target?.lane === done.rect.lane1 && target.bar === done.rect.bar1;
		// Where the landing bar is on the page, so the picture can fly there
		const landed =
			target && !sameSpot
				? document.querySelector<HTMLElement>(
						`[data-lane="${done.over?.lane}"][data-bar="${done.over?.bar}"]`
					)
				: null;
		let filled: Rect | undefined;
		if (target && !sameSpot) {
			// Moving: the old bars are emptied first, so a drop that overlaps them still works
			if (done.move)
				for (let l = done.rect.lane1; l <= done.rect.lane2; l += 1)
					for (let b = done.rect.bar1; b <= done.rect.bar2; b += 1) emptyBar(l, b);
			filled = putGrab(taken, target.lane, target.bar);
			// A move that could not land puts everything back
			if (!filled && done.move) putGrab(taken, done.rect.lane1, done.rect.bar1);
		}
		ghost = { x: done.x, y: done.y, text, colour };
		if (filled) {
			pickRect(filled);
			const box = landed?.getBoundingClientRect();
			void flyGhost(
				box ? box.left + box.width / 2 - done.x : 0,
				box ? box.top + box.height / 2 - done.y : 0,
				true
			);
		} else {
			void flyGhost(done.startX - done.x, done.startY - done.y, false);
		}
	}

	// The ruler of bar numbers: drag over it to pick a region to loop. Pressing the only bar of the
	// region again clears it.
	let rulerDrag = false;
	// A press on a bar number sets where the song starts; dragging over several picks a region to loop
	let rulerFrom = -1;
	let rulerMoved = false;
	function rulerDown(event: PointerEvent, bar: number): void {
		if (event.button !== 0) return;
		loopFrom = bar;
		loopTo = bar;
		rulerFrom = bar;
		rulerMoved = false;
		rulerDrag = true;
	}
	// The press ended: a press without a drag moves the start and takes the loop away
	function rulerUp(): void {
		if (!rulerDrag) return;
		rulerDrag = false;
		if (rulerMoved) return;
		loopFrom = undefined;
		loopTo = undefined;
		void playFrom(rulerFrom);
	}
	function clearLoop(): void {
		loopFrom = undefined;
		loopTo = undefined;
	}

	// The keyboard on the timeline: arrows move (with Shift they pick a group of bars), Enter or
	// Space opens the bar, Ctrl+C copies the picked bars, Ctrl+V pastes them and Delete empties them
	let timelineElement = $state<HTMLElement>();
	function barKey(event: KeyboardEvent, laneIndex: number, bar: number): void {
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [0, -1],
			ArrowRight: [0, 1],
			ArrowUp: [-1, 0],
			ArrowDown: [1, 0],
			Home: [0, -bar],
			End: [0, bars - 1 - bar]
		};
		const move = moves[event.key];
		if (move) {
			event.preventDefault();
			const nextLane = Math.min(lanes.length - 1, Math.max(0, laneIndex + move[0]));
			const nextBar = Math.min(bars - 1, Math.max(0, bar + move[1]));
			select(nextLane, nextBar, event.shiftKey);
			timelineElement
				?.querySelector<HTMLElement>(`[data-lane="${nextLane}"][data-bar="${nextBar}"]`)
				?.focus();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			void openEditor(laneIndex, bar);
		} else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
			event.preventDefault();
			if (!inPicked(laneIndex, bar)) select(laneIndex, bar);
			copyBar();
		} else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
			event.preventDefault();
			if (!inPicked(laneIndex, bar)) select(laneIndex, bar);
			pasteBar();
		} else if (event.key === 'Delete' || event.key === 'Backspace') {
			event.preventDefault();
			if (!inPicked(laneIndex, bar)) select(laneIndex, bar);
			emptyPicked();
		}
	}

	// A small picture of what is in a bar, as one path (a bar for each note), for the timeline. A
	// tune is drawn on the same pitch scale in every bar (the notes from C3 to C6, with anything
	// outside pinned to the edge), so a bar that was moved down an octave looks lower. Drums have no
	// pitch, so they are spread over the range they use.
	const TUNE_LOW = 48;
	const TUNE_HIGH = 84;
	function previewPath(notes: SongNote[], drums: boolean): string {
		if (notes.length === 0) return '';
		const pitches = notes.map((note) => note.pitch);
		const low = drums ? Math.min(...pitches) : TUNE_LOW;
		const high = drums ? Math.max(...pitches) : TUNE_HIGH;
		const span = Math.max(high - low, 1);
		return notes
			.map((note) => {
				const pitch = Math.min(high, Math.max(low, note.pitch));
				const y = 1 + ((high - pitch) / span) * 7;
				return `M${note.step} ${y.toFixed(1)}h${note.length}v1.6h-${note.length}z`;
			})
			.join('');
	}
	const previews = $derived(
		lanes.map((item) =>
			Array.from({ length: bars }, (_, bar) =>
				previewPath(barNotes(item, bar), item.kind === 'drums')
			)
		)
	);
	// The octaves of a tune bar for its label, like "3" or "3 to 4" (C4 is the middle of the piano
	// and starts octave 4). Nothing for drums or an empty bar.
	function octaveLabel(item: Lane, notes: SongNote[]): string {
		if (item.kind === 'drums' || notes.length === 0) return '';
		const pitches = notes.map((note) => note.pitch);
		const low = Math.floor(Math.min(...pitches) / 12) - 1;
		const high = Math.floor(Math.max(...pitches) / 12) - 1;
		return low === high ? `${low}` : `${low}-${high}`;
	}
	// What the bar says to a screen reader: its place, its notes, and how high or low they are
	function barDescription(laneIndex: number, bar: number): string {
		const item = lanes[laneIndex];
		const notes = barNotes(item, bar);
		if (notes.length === 0) return `${barName(laneIndex, bar)}, empty`;
		const pitches = notes.map((note) => note.pitch);
		const range =
			item.kind === 'drums'
				? ''
				: `, ${noteName(Math.min(...pitches))} to ${noteName(Math.max(...pitches))}`;
		return `${barName(laneIndex, bar)}, ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}${range}`;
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
		masterMeter: ToneModule.Meter;
		// For the picture of the sound (SongScope)
		wave: ToneModule.Analyser;
		spectrum: ToneModule.Analyser;
	};
	let engine: Engine | undefined;
	// By lane number: the drums of a drums lane, the sampler of an instrument lane (and the
	// instrument it was loaded for), and a level meter for each
	let drumPlayers: (DrumRack | undefined)[] = [];
	let samplers: (ToneModule.Sampler | undefined)[] = [];
	let samplerFor: string[] = [];
	let meters: (ToneModule.Meter | undefined)[] = [];
	const rig = (): SongRig => ({ drums: drumPlayers, samplers });
	// Lets go of a lane's sounds (the lane was removed)
	function dropLaneNodes(index: number): void {
		drumPlayers.splice(index, 1)[0]?.dispose();
		samplers.splice(index, 1)[0]?.dispose();
		meters.splice(index, 1)[0]?.dispose();
		samplerFor.splice(index, 1);
	}
	// Lets go of the sounds of every lane after the last one there is now
	function trimLaneNodes(): void {
		for (const list of [drumPlayers, samplers, meters])
			for (const node of list.splice(lanes.length)) node?.dispose();
		samplerFor.splice(lanes.length);
	}
	let loading = $state(false);
	let loadError = $state('');

	// Waits for one set of samples to arrive, or says plainly that they did not
	function waitFor(
		start: (done: () => void, failed: (error: Error) => void) => void
	): Promise<void> {
		return new Promise((done, failed) => start(() => done(), failed));
	}

	// Loads Tone.js (once), then the sounds of every lane that does not have them yet. Returns false
	// if something could not be loaded.
	async function loadEngine(): Promise<boolean> {
		loading = true;
		loadError = '';
		try {
			if (!engine) {
				const tone = await import('tone');
				const chain = buildChain(tone);
				const wave = new tone.Analyser('waveform', 256);
				const spectrum = new tone.Analyser('fft', 64);
				chain.limiter.connect(wave);
				chain.limiter.connect(spectrum);
				const masterMeter = new tone.Meter({ smoothing: 0.8 });
				chain.limiter.connect(masterMeter);
				engine = { tone, ...chain, masterMeter, wave, spectrum };
			}
			const { tone, input } = engine;
			await Promise.all(
				lanes.map((item, index) => {
					if (item.kind === 'drums') {
						if (drumPlayers[index]) return Promise.resolve();
						return waitFor((done, failed) => {
							const players = new DrumRack(tone, { onload: done, onerror: failed }).connect(input);
							drumPlayers[index] = players;
							const meter = new tone.Meter({ smoothing: 0.8 });
							players.connect(meter);
							meters[index] = meter;
						});
					}
					const instrumentId = item.instrument ?? '';
					if (samplerFor[index] === instrumentId && samplers[index]) return Promise.resolve();
					samplers[index]?.dispose();
					meters[index]?.dispose();
					samplers[index] = undefined;
					meters[index] = undefined;
					samplerFor[index] = '';
					return waitFor((done, failed) => {
						samplers[index] = makeSampler(tone, instrumentId, input, {
							onload: done,
							onerror: failed
						});
						const meter = new tone.Meter({ smoothing: 0.8 });
						samplers[index]?.connect(meter);
						meters[index] = meter;
					}).then(() => {
						samplerFor[index] = instrumentId;
					});
				})
			);
			applyEffects();
			applyMaster();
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

	// Puts the knobs and the lane volumes on the live sound
	function applyEffects(): void {
		if (!engine) return;
		tuneChain(engine, fx, playbackGain(sound.settings.volume) * (fx.volume / 100));
		applyLaneLevels(rig(), lanes);
	}

	// The listening volume: 100% is the song as it is, lower is quieter (in decibels, like a mixing desk)
	function applyMaster(): void {
		if (!engine) return;
		const speakers = engine.tone.getDestination();
		speakers.mute = masterMuted || masterVolume === 0;
		speakers.volume.value = masterVolume === 0 ? -100 : 20 * Math.log10(masterVolume / 100);
	}
	$effect(() => {
		void [masterVolume, masterMuted];
		applyMaster();
		try {
			localStorage.setItem('song-forge-master', String(masterVolume));
		} catch {
			// not remembered
		}
	});
	$effect(() => {
		try {
			localStorage.setItem('song-forge-scope', scopeMode);
		} catch {
			// not remembered
		}
	});

	// ---- playing ----
	let playing = $state(false);
	// The step (0 to 15) and the bar that are sounding now, for the highlights (-1 when stopped)
	let current = $state(-1);
	let playingBar = $state(-1);
	let step = 0;
	// Steps of clicks still to play before the song starts, and the click's sound
	let leadIn = 0;
	let clicker: ToneModule.Synth | undefined;

	// Keeps the playing bar in view when the timeline is wider than the page
	function follow(bar: number): void {
		const box = timelineElement;
		if (!box || bar < 0 || !followOn) return;
		const left = HEADER_PX + bar * barPx;
		if (left < box.scrollLeft + HEADER_PX || left + barPx > box.scrollLeft + box.clientWidth)
			box.scrollLeft = Math.max(0, left - HEADER_PX - barPx * 2);
	}

	// A click for the metronome and the count-in: higher on the first beat of a bar
	function click(time: number, first: boolean): void {
		clicker?.triggerAttackRelease(first ? 'C6' : 'G5', '32n', time);
	}
	// Called by the clock for every step. `time` is exactly when the step must sound.
	function playStep(time: number): void {
		if (!engine) return;
		if (leadIn > 0) {
			// The count-in: a click on each beat of one bar, and nothing else
			if ((leadTotal - leadIn) % 4 === 0) click(time, (leadTotal - leadIn) % STEPS === 0);
			leadIn -= 1;
			return;
		}
		const count = step;
		step += 1;
		const column = count % STEPS;
		if (metronome && column % 4 === 0 && (clickBeats === 'every' || column === 0))
			click(time, column === 0);
		let bar = -1;
		let notesAt: (index: number) => SongNote[];
		if (loopClip) {
			// Only the bar being edited, over and over
			const [editedLane, editedBar] = [activeLane, barNumber];
			notesAt = (index) =>
				index === editedLane && lanes[index]
					? barNotes(lanes[index], editedBar).filter((note) => note.step === column)
					: [];
		} else {
			const first = region?.start ?? 0;
			const length = region ? region.end - region.start + 1 : bars;
			// With Loop off the song plays once and stops (the last notes still ring out)
			if (!loopSong && Math.floor(count / STEPS) >= length) {
				engine.tone.getDraw().schedule(stop, time);
				return;
			}
			bar = first + (Math.floor(count / STEPS) % length);
			const at = bar * STEPS + column;
			notesAt = (index) => (lanes[index] ? notesAtStep(lanes[index], at) : []);
		}
		triggerSongStep(rig(), lanes, time, {
			stepSeconds: 60 / tempo / 4,
			audible,
			drumAudible,
			notesAt
		});
		// The picture is drawn when the sound is heard, not when it is scheduled
		engine.tone.getDraw().schedule(() => {
			current = column;
			playingBar = bar;
			movePlayhead(bar, column);
			follow(bar);
		}, time);
	}

	// ---- downloading the song ----
	// The song is played into a recording instead of the speakers (Tone's "Offline" rendering), which
	// is much faster than real time, then saved as a mono WAV file on the member's own computer.
	// Nothing is sent to the site. It records the whole song once (not just the bars looped), with the
	// knobs, lane volumes and mute and solo as they are now, plus 3 seconds for the echo and reverb
	// to fade. The site volume is left out, so the file is the same whatever the member's comfort
	// settings are. At the slowest speed 64 bars last about four minutes, so the most is 5 minutes.
	const EXPORT_MAX_SECONDS = 300;
	let exporting = $state(false);
	async function exportWav(): Promise<void> {
		if (exporting || loading) return;
		// The live song stops first: while the recording is made Tone uses a separate audio context
		stop();
		exporting = true;
		loadError = '';
		try {
			const tone = engine?.tone ?? (await import('tone'));
			const totalSteps = bars * STEPS;
			const seconds = Math.min(EXPORT_MAX_SECONDS, (totalSteps * 60) / tempo / 4 + 3);
			const recording = await tone.Offline(async ({ transport }) => {
				const chain = buildChain(tone);
				tuneChain(chain, fx, fx.volume / 100);
				const offline: SongRig = {
					drums: lanes.map((item) =>
						item.kind === 'drums' ? new DrumRack(tone).connect(chain.input) : undefined
					),
					samplers: lanes.map((item) =>
						item.kind === 'instrument'
							? makeSampler(tone, item.instrument ?? '', chain.input)
							: undefined
					)
				};
				await tone.loaded();
				applyLaneLevels(offline, lanes);
				transport.bpm.value = tempo;
				transport.swing = swing / 100;
				transport.swingSubdivision = '16n';
				let count = 0;
				transport.scheduleRepeat((time) => {
					if (count >= totalSteps) return;
					const at = count;
					triggerSongStep(offline, lanes, time, {
						stepSeconds: 60 / tempo / 4,
						audible,
						drumAudible,
						notesAt: (index) => (lanes[index] ? notesAtStep(lanes[index], at) : [])
					});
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
			toast.success('Sound file made', { description: 'It is in your downloads.' });
		} catch {
			loadError = 'Could not make the WAV file. Check your internet and try again.';
		} finally {
			exporting = false;
		}
	}

	// Saves the notes as a .mid file for other music software: every lane, as it is on the timeline.
	// No sound is recorded, so it is quick.
	async function exportMidi(): Promise<void> {
		if (exporting) return;
		exporting = true;
		loadError = '';
		try {
			const bytes = await songToMidi(JSON.parse(serialized) as SongProject, title);
			if (bytes) {
				downloadMidi(bytes, title);
				toast.success('Notes file made', { description: 'It is in your downloads.' });
			} else loadError = 'Put some notes on the timeline first, then download the MIDI file.';
		} catch {
			loadError = 'Could not make the MIDI file. Try again.';
		} finally {
			exporting = false;
		}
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
		if (!clicker) {
			clicker = new tone.Synth({
				oscillator: { type: 'triangle' },
				envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.05 },
				volume: -8
			}).toDestination();
		}
		// Start at the bar that was picked on the ruler (inside the loop, if there is one)
		const from = loopClip
			? 0
			: region
				? startAt >= region.start && startAt <= region.end
					? startAt - region.start
					: 0
				: startAt;
		step = from * STEPS;
		leadTotal = STEPS * countBars;
		leadIn = countIn ? leadTotal : 0;
		transport.scheduleRepeat(playStep, '16n');
		transport.start();
		playing = true;
	}

	// The moving line over the timeline: where it is (in pixels along the lanes) and whether it jumps
	// there or glides. At each step it is sent to where the next step starts, over the time that the
	// step lasts, so it moves smoothly along with the sound.
	let playX = $state<number>();
	let playJump = $state(true);
	function movePlayhead(bar: number, column: number): void {
		if (bar < 0) {
			playX = undefined;
			return;
		}
		const start = HEADER_PX + (bar + column / STEPS) * barPx;
		const end = start + barPx / STEPS;
		if (!motion.allowed('screens')) {
			playJump = true;
			playX = start;
		} else if (playX === undefined || Math.abs(playX - start) > 1) {
			// Coming from somewhere else (the start, or a loop): jump to the step, then glide
			playJump = true;
			playX = start;
			requestAnimationFrame(() =>
				requestAnimationFrame(() => {
					playJump = false;
					playX = end;
				})
			);
		} else {
			playJump = false;
			playX = end;
		}
	}
	function togglePlay(): void {
		if (playing) stop();
		else void play();
	}
	// Starts again from another bar (the song keeps playing if it was playing)
	async function playFrom(bar: number): Promise<void> {
		startBar = bar;
		if (!playing) return;
		stop();
		await play();
	}
	function stop(): void {
		clearTimeout(auditionTimer);
		playX = undefined;
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.stop();
		transport.cancel();
		playing = false;
		current = -1;
		playingBar = -1;
	}

	// After a knob is let go, a stopped song plays for one bar and then stops, so the change can be
	// heard. A song that is already playing just carries on with the new setting.
	let auditionTimer: ReturnType<typeof setTimeout> | undefined;
	async function audition(): Promise<void> {
		if (playing || loading) return;
		await play();
		if (playing) auditionTimer = setTimeout(stop, (240 / tempo) * 1000);
	}

	// The latest level of each meter bar, from 0 to 1: each lane, then the whole mix
	function meterLevels(): number[] {
		if (!engine) return [];
		const level = (meter: ToneModule.Meter | undefined): number => {
			const value = meter?.getValue();
			return Math.min(1, Math.max(0, ((typeof value === 'number' ? value : -100) + 50) / 50));
		};
		return [...lanes.map((_, index) => level(meters[index])), level(engine.masterMeter)];
	}

	// While the song plays and movement is allowed, the small meters on the track names follow the sound
	$effect(() => {
		if (!playing || !motion.allowed('screens')) {
			trackLevels = [];
			return;
		}
		let frame = 0;
		const tick = (): void => {
			trackLevels = meterLevels().slice(0, -1);
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	// Tempo and swing change the song as it plays, and the knobs, lane volumes and the site volume
	// follow at once
	$effect(() => {
		// Read everything first. If this stopped before reading them (because the engine is not loaded
		// yet), Svelte would never learn that this depends on them, and they would not update live.
		const wanted = { tempo, swing };
		void [fx.volume, fx.reverb, fx.echo, fx.filter, fx.crunch, sound.settings.volume];
		void lanes.map((item) => item.level);
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.bpm.value = wanted.tempo;
		transport.swing = wanted.swing / 100;
		applyEffects();
	});
	// Another instrument (or a new lane) is loaded as soon as it is picked, even while the song plays
	$effect(() => {
		const wanted = lanes.map((item) => (item.kind === 'drums' ? '' : (item.instrument ?? '')));
		if (
			engine &&
			!loading &&
			wanted.some((id, index) => (id === '' ? !drumPlayers[index] : samplerFor[index] !== id))
		)
			void loadEngine();
	});

	onMount(() => () => {
		// Leaving the page stops the song and lets go of everything Tone.js was holding
		history.stop();
		if (!engine) return;
		const transport = engine.tone.getTransport();
		transport.stop();
		transport.cancel();
		clicker?.dispose();
		clicker = undefined;
		for (const list of [drumPlayers, samplers, meters]) for (const node of list) node?.dispose();
		// The listening volume belongs to this page only
		const speakers = engine.tone.getDestination();
		speakers.mute = false;
		speakers.volume.value = 0;
		engine.masterMeter.dispose();
		for (const node of [engine.input, engine.filter, engine.crunch, engine.echo, engine.reverb])
			node.dispose();
		engine.wave.dispose();
		engine.spectrum.dispose();
		engine.gain.dispose();
		engine.limiter.dispose();
		engine = undefined;
	});

	// ---- undo, redo and importing: putting a whole song in place ----
	function applySong(next: SongProject): void {
		const laneCount = lanes.length;
		tempo = next.tempo;
		swing = next.swing;
		bars = next.bars;
		fx = { ...next.effects };
		key = next.key;
		selection = undefined;
		sections = copy(next.sections);
		chords = [...next.chords];
		lanes = copy(next.lanes);
		activeLane = Math.min(activeLane, lanes.length - 1);
		cursor = { lane: Math.min(cursor.lane, lanes.length - 1), bar: Math.min(cursor.bar, bars - 1) };
		// Mute and solo go by lane number, so they start again if lanes were added or removed
		if (laneCount !== lanes.length) {
			muted = {};
			soloed = {};
			drumMuted = {};
		}
		// A lane that is gone lets go of its sounds
		trimLaneNodes();
	}
	// Says in words what changed between two states of the song, for the history list
	function describeChange(before: string, after: string): string {
		let a: SongProject;
		let b: SongProject;
		try {
			a = JSON.parse(before) as SongProject;
			b = JSON.parse(after) as SongProject;
		} catch {
			return 'Change';
		}
		if (a.tempo !== b.tempo) return `Speed ${b.tempo} bpm`;
		if (a.swing !== b.swing) return `Swing ${b.swing}`;
		if (a.key !== b.key) return `Key of ${b.key}`;
		if (a.bars !== b.bars) return `${b.bars} bars long`;
		if (JSON.stringify(a.effects) !== JSON.stringify(b.effects)) return 'Effects';
		if (JSON.stringify(a.sections) !== JSON.stringify(b.sections)) return 'Sections';
		if (JSON.stringify(a.chords) !== JSON.stringify(b.chords)) return 'Chords';
		if (a.lanes.length !== b.lanes.length)
			return b.lanes.length > a.lanes.length ? 'Added a track' : 'Removed a track';
		const changed: string[] = [];
		b.lanes.forEach((one, laneIndex) => {
			const old = a.lanes[laneIndex];
			if (old.instrument !== one.instrument) changed.push(`${one.instrument ?? ''} instrument`);
			else if (old.level !== one.level) changed.push('volume');
			else {
				for (let bar = 0; bar < b.bars; bar += 1)
					if (JSON.stringify(barNotes(one, bar)) !== JSON.stringify(barNotes(old, bar)))
						changed.push(`${laneName(laneIndex)}, bar ${bar + 1}`);
				if (changed.length === 0 && JSON.stringify(one.clips) !== JSON.stringify(old.clips))
					changed.push(`${laneName(laneIndex)} clip`);
			}
		});
		if (changed.length === 0) return 'Change';
		return changed.length === 1
			? `Changed ${changed[0]}`
			: `Changed ${changed.length} bars (${changed[0]} and more)`;
	}
	const history = createHistory({
		state: () => serialized,
		apply: (text) => applySong(JSON.parse(text) as SongProject),
		readonly: () => readonly,
		describe: describeChange
	});
	const { undo, redo } = history;

	// Public, for the page around (the challenges): read the song
	export function getSong(): SongProject {
		return JSON.parse(serialized) as SongProject;
	}

	// ---- importing a MIDI file ----
	let fileInput = $state<HTMLInputElement>();
	let importMessages = $state<string[]>([]);
	let importError = $state('');
	let importing = $state(false);
	// The file that was chosen, what is in it, and the choices so far (the options panel shows it)
	let importPlan = $state<
		{ name: string; bytes: Uint8Array; scan: Scan; options: ImportOptions } | undefined
	>(undefined);
	async function importFile(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		await importFromFile(file);
	}
	// Reads a MIDI file that was chosen or dropped on the page, and opens the options panel for it
	async function importFromFile(file: File | undefined): Promise<void> {
		if (!file || readonly) return;
		importError = '';
		importMessages = [];
		importPlan = undefined;
		importing = true;
		try {
			const bytes = new Uint8Array(await file.arrayBuffer());
			const scanned = await scanMidi(bytes);
			if ('error' in scanned) {
				importError = scanned.error;
				return;
			}
			importPlan = { name: file.name, bytes, ...scanned };
		} catch {
			importError = 'Could not read that file. Try another .mid file.';
		} finally {
			importing = false;
		}
	}
	// What the choices so far would bring in, counted before anything is built
	const importEstimate = $derived(
		importPlan ? estimateImport(importPlan.scan, importPlan.options) : undefined
	);
	// What the choices would really bring in, from building the song (a moment after the last choice):
	// `before` notes were found and `after` are left once repeated bars are kept only once
	let importCounts = $state<{ before: number; after: number } | undefined>(undefined);
	let countTicket = 0;
	$effect(() => {
		const plan = importPlan;
		if (!plan) {
			importCounts = undefined;
			return;
		}
		const options = $state.snapshot(plan.options);
		const ticket = ++countTicket;
		const timer = setTimeout(() => {
			void midiToSong(plan.bytes, options).then((result) => {
				if (ticket !== countTicket) return;
				importCounts = 'error' in result ? { before: 0, after: 0 } : result.counts;
			});
		}, 250);
		return () => clearTimeout(timer);
	});
	const importNotes = $derived(importCounts ? importCounts.after : (importEstimate?.notes ?? 0));
	// Builds the song from the file and the choices, and puts it in place of this song
	async function runImport(): Promise<void> {
		const plan = importPlan;
		if (!plan || readonly) return;
		importError = '';
		importing = true;
		try {
			const result = await midiToSong(plan.bytes, $state.snapshot(plan.options));
			if ('error' in result) {
				importError = result.error;
				return;
			}
			if (songNotes > 0) {
				const built = result;
				ask = {
					title: 'Replace this song?',
					text: `The song in the tool will be replaced by "${plan.name}". You can undo it with Ctrl+Z.`,
					yes: 'Replace the song',
					run: () => finishImport(plan.name, built)
				};
				return;
			}
			finishImport(plan.name, result);
		} catch {
			importError = 'Could not read that file. Try another .mid file.';
		} finally {
			importing = false;
		}
	}
	// Puts the built song in place of this one
	function finishImport(name: string, result: { song: SongProject; messages: string[] }): void {
		stop();
		applySong(result.song);
		// A new song starts on its first bar of its first instrument
		select(
			Math.max(
				0,
				lanes.findIndex((item) => item.kind === 'instrument')
			),
			0
		);
		muted = {};
		soloed = {};
		drumMuted = {};
		clearLoop();
		importMessages = [`Imported "${name}": ${result.song.bars} bars.`, ...result.messages];
		importPlan = undefined;
		toast.success(`Imported "${name}"`, {
			description: `${result.song.bars} bars. Ctrl+Z brings back the old song.`,
			action: { label: 'Undo', onClick: undo }
		});
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();
	function keydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && tour >= 0) tour = -1;
		// Space plays and stops, and Home goes back to the first bar, unless the key is for something
		// else that has the focus (a box to type in, a button, a square of the grid)
		const target = event.target instanceof Element ? event.target : undefined;
		const typing = target?.closest('input, textarea, select, [contenteditable="true"]');
		const onButton = target?.closest('button, a, [role="menuitem"], [role="option"], [role="tab"]');
		if (!typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
			if (event.key === ' ' && (!onButton || target?.closest('[data-bar]'))) {
				event.preventDefault();
				togglePlay();
				return;
			}
			if (event.key === 'Home' && !target?.closest('[data-bar]')) {
				event.preventDefault();
				void playFrom(0);
				timelineElement?.scrollTo({ left: 0 });
				return;
			}
		}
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

	// ---- speed, key, drag and drop of a MIDI file ----
	// Sets the speed (and moves a song that is playing to it straight away)
	function setTempo(next: number): void {
		if (readonly) return;
		tempo = Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(next)));
		if (engine) engine.tone.getTransport().bpm.value = tempo;
		toast(`Speed: ${tempo} bpm`, { id: 'tempo' });
	}
	// Tap the beat on a button or the T key: the speed is worked out from the last few taps
	let taps: number[] = [];
	function tapTempo(): void {
		if (readonly) return;
		const now = performance.now();
		if (taps.length > 0 && now - taps[taps.length - 1] > 2000) taps = [];
		taps = [...taps, now].slice(-6);
		if (taps.length < 2) {
			toast('Keep tapping the beat…', { id: 'tempo' });
			return;
		}
		const gaps = taps.slice(1).map((time, index) => time - taps[index]);
		setTempo(60000 / (gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length));
	}
	// The quick list of speeds, for a right-click on the speed or the button beside it
	function tempoMenu(): MenuEntry[] {
		return [
			{ heading: 'Speed' },
			...TEMPO_PRESETS.map((one): MenuEntry => ({
				label: one.label,
				key: `${one.bpm} bpm`,
				icon: tempo === one.bpm ? 'check' : undefined,
				action: () => setTempo(one.bpm),
				off: readonly
			})),
			'separator',
			{ label: 'Half speed', action: () => setTempo(tempo / 2), off: readonly },
			{ label: 'Double speed', action: () => setTempo(tempo * 2), off: readonly },
			{ label: 'Tap the beat', icon: 'gauge', key: 'T', action: tapTempo, off: readonly }
		];
	}
	function openTempoMenu(event: MouseEvent): void {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		openOwnMenu(box.left, box.bottom + 4, 'Speed', tempoMenu());
	}
	function openKeyMenu(event: MouseEvent): void {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		openOwnMenu(box.left, box.bottom + 4, 'Key', [
			{ heading: 'Key of the song' },
			...KEYS.map((name): MenuEntry => ({
				label: `${name} major`,
				icon: key === name ? 'check' : undefined,
				action: () => (key = name),
				off: readonly
			}))
		]);
	}
	// A MIDI file dropped anywhere on the tool opens the same options panel as the Import button
	let dropping = $state(false);
	function dragOver(event: DragEvent): void {
		if (readonly || !event.dataTransfer?.types.includes('Files')) return;
		event.preventDefault();
		dropping = true;
	}
	function dropFile(event: DragEvent): void {
		const file = event.dataTransfer?.files?.[0];
		dropping = false;
		if (readonly || !file) return;
		event.preventDefault();
		if (/\.midi?$/i.test(file.name)) void importFromFile(file);
		else toast.error('That is not a MIDI file', { description: 'Drop a file that ends in .mid.' });
	}

	// ---- the menu bar, the search box and the shortcuts: one list of what Song Maker can do ----
	// Opens the picker of the picked track's instrument (or drum kit) beside its name
	function changeSound(): void {
		const box = document
			.querySelector<HTMLElement>(`[data-lanehead="${activeLane}"]`)
			?.getBoundingClientRect();
		openInstrumentPicker(activeLane, (box?.left ?? 160) + 40, box?.bottom ?? 220);
	}
	const commands = $derived.by((): SongCommand[] => {
		const soundOnly = lane.kind === 'drums' ? 'drum kit' : 'instrument';
		const list: SongCommand[] = [
			{
				id: 'new',
				menu: 'File',
				label: 'New song (clear everything)…',
				icon: 'file-plus',
				run: askClearSong,
				off: readonly,
				words: 'empty start again blank'
			},
			{
				id: 'projects',
				menu: 'File',
				label: 'All projects',
				icon: 'folder-open',
				run: () => void goto(resolve('/(member)/projects')),
				off: standalone,
				words: 'open close leave'
			},
			{
				id: 'save',
				menu: 'File',
				label: 'Save',
				icon: 'save',
				keys: 'Ctrl+S',
				run: () => saver?.save(),
				off: readonly || standalone,
				divider: true
			},
			{
				id: 'import',
				menu: 'File',
				label: 'Import a MIDI file…',
				icon: 'upload',
				keys: 'Alt+I',
				run: () => fileInput?.click(),
				off: readonly || importing,
				divider: true,
				words: 'open bring in mid midi'
			},
			{
				id: 'download-wav',
				menu: 'File',
				label: 'Download the sound (.wav)',
				icon: 'download',
				keys: 'Alt+W',
				run: () => void exportWav(),
				off: readonly || exporting || loading,
				words: 'export audio mp3 save'
			},
			{
				id: 'download-midi',
				menu: 'File',
				label: 'Download the notes (.mid)',
				icon: 'download',
				run: () => void exportMidi(),
				off: readonly || exporting || loading,
				words: 'export midi mid'
			},
			...SONG_TEMPLATES.map((one, index): SongCommand => ({
				id: `template-${one.id}`,
				menu: 'File',
				label: `Start from “${one.label}”`,
				icon: 'music',
				run: () => {
					applyTemplate(one.id);
					toast(`Started from “${one.label}”`, {
						action: { label: 'Undo', onClick: undo }
					});
				},
				off: readonly,
				divider: index === 0,
				words: 'template example ready-made song'
			})),
			{
				id: 'undo',
				menu: 'Edit',
				label: 'Undo',
				icon: 'undo-2',
				keys: 'Ctrl+Z',
				run: undo,
				off: history.undoCount === 0
			},
			{
				id: 'redo',
				menu: 'Edit',
				label: 'Redo',
				icon: 'redo-2',
				keys: 'Ctrl+Y',
				run: redo,
				off: history.redoCount === 0
			},
			{
				id: 'copy-bars',
				menu: 'Edit',
				label: 'Copy the picked bars',
				icon: 'copy',
				keys: 'Ctrl+C',
				run: () => {
					copyBar();
					toast('Copied', { description: 'Pick a bar and press Ctrl+V to put it there.' });
				},
				off: readonly,
				divider: true
			},
			{
				id: 'paste-bars',
				menu: 'Edit',
				label: 'Paste',
				icon: 'clipboard-paste',
				keys: 'Ctrl+V',
				run: pasteBar,
				off: readonly || !canPaste
			},
			{
				id: 'duplicate-clip',
				menu: 'Edit',
				label: 'Duplicate this clip',
				icon: 'copy-plus',
				run: duplicateClip,
				off: readonly || !clipHere
			},
			{
				id: 'clear-track',
				menu: 'Edit',
				label: 'Clear this track',
				icon: 'eraser',
				run: () => emptyLane(activeLane),
				off: readonly || lane.clips.length === 0,
				divider: true
			},
			{
				id: 'clear-song',
				menu: 'Edit',
				label: 'Clear the whole song…',
				icon: 'trash-2',
				run: askClearSong,
				off: readonly || songNotes === 0
			},
			{
				id: 'palette',
				menu: 'Edit',
				label: 'Search for anything…',
				icon: 'search',
				keys: 'Ctrl+K',
				run: () => (paletteOpen = true),
				divider: true
			},
			{
				id: 'add-tune',
				menu: 'Track',
				label: 'Add a tune track',
				icon: 'plus',
				run: addLane,
				off: readonly || instrumentLanes >= MAX_INSTRUMENT_LANES
			},
			...DRUM_KITS.filter((kit) => kit.id !== 'all').map((kit): SongCommand => ({
				id: `add-drums-${kit.id}`,
				menu: 'Track',
				label: `Add a drums track: ${kit.label}`,
				icon: 'plus',
				run: () => addDrumLane(kit.id),
				off: readonly || drumLanes >= MAX_DRUM_LANES,
				words: 'percussion kit'
			})),
			{
				id: 'change-sound',
				menu: 'Track',
				label: `Change the ${soundOnly} of this track…`,
				icon: 'shuffle',
				run: changeSound,
				off: readonly,
				divider: true,
				words: 'instrument kit sound'
			},
			{
				id: 'rename-track',
				menu: 'Track',
				label: 'Rename this track',
				icon: 'pencil',
				run: () => (renamingLane = activeLane),
				off: readonly
			},
			{
				id: 'duplicate-track',
				menu: 'Track',
				label: 'Duplicate this track',
				icon: 'copy-plus',
				run: () => duplicateLane(activeLane),
				off: readonly || lane.kind !== 'instrument' || instrumentLanes >= MAX_INSTRUMENT_LANES
			},
			{
				id: 'mute-track',
				menu: 'Track',
				label: 'Mute this track',
				icon: 'volume-x',
				keys: 'M',
				checked: Boolean(muted[activeLane]),
				run: () => (muted[activeLane] = !muted[activeLane]),
				divider: true
			},
			{
				id: 'solo-track',
				menu: 'Track',
				label: 'Play this track alone (solo)',
				icon: 'volume-2',
				keys: 'S',
				checked: Boolean(soloed[activeLane]),
				run: () => (soloed[activeLane] = !soloed[activeLane])
			},
			{
				id: 'remove-track',
				menu: 'Track',
				label: 'Remove this track',
				icon: 'x',
				run: () => removeLane(activeLane),
				off: readonly || (lane.kind === 'instrument' ? instrumentLanes <= 1 : drumLanes <= 1),
				divider: true
			},
			{
				id: 'play',
				menu: 'Play',
				label: playing ? 'Stop' : 'Play',
				icon: playing ? 'square' : 'play',
				keys: 'Space',
				run: togglePlay,
				off: loading
			},
			{
				id: 'to-start',
				menu: 'Play',
				label: 'Back to the first bar',
				icon: 'arrow-left',
				keys: 'Home',
				run: () => {
					void playFrom(0);
					timelineElement?.scrollTo({ left: 0 });
				}
			},
			{
				id: 'loop',
				menu: 'Play',
				label: 'Loop the song',
				icon: 'repeat',
				keys: 'L',
				checked: loopSong,
				run: () => (loopSong = !loopSong),
				divider: true,
				words: 'repeat'
			},
			{
				id: 'loop-bar',
				menu: 'Play',
				label: 'Repeat only the bar I am editing',
				icon: 'repeat',
				checked: loopClip,
				run: () => (loopClip = !loopClip)
			},
			{
				id: 'click',
				menu: 'Play',
				label: 'Click (a tick on every beat)',
				icon: 'clock',
				keys: 'C',
				checked: metronome,
				run: () => (metronome = !metronome),
				words: 'metronome'
			},
			{
				id: 'count-in',
				menu: 'Play',
				label: 'Count in before the song',
				icon: 'alarm-clock',
				checked: countIn,
				run: () => (countIn = !countIn)
			},
			{
				id: 'follow',
				menu: 'Play',
				label: 'Follow the song as it plays',
				icon: 'eye',
				checked: followOn,
				run: () => (followOn = !followOn)
			},
			{
				id: 'mute-all',
				menu: 'Play',
				label: 'Mute the listening volume',
				icon: 'volume-x',
				keys: 'Shift+M',
				checked: masterMuted,
				run: () => (masterMuted = !masterMuted),
				divider: true,
				words: 'sound off speakers'
			},
			{
				id: 'tap',
				menu: 'Play',
				label: 'Tap the beat to set the speed',
				icon: 'gauge',
				keys: 'T',
				run: tapTempo,
				off: readonly,
				divider: true,
				words: 'tempo bpm'
			},
			{
				id: 'slower',
				menu: 'Play',
				label: 'Slower by 1 bpm',
				icon: 'gauge',
				keys: '[',
				run: () => setTempo(tempo - 1),
				off: readonly,
				words: 'tempo speed'
			},
			{
				id: 'faster',
				menu: 'Play',
				label: 'Faster by 1 bpm',
				icon: 'gauge',
				keys: ']',
				run: () => setTempo(tempo + 1),
				off: readonly,
				words: 'tempo speed'
			},
			{
				id: 'much-slower',
				menu: 'Play',
				label: 'Slower by 5 bpm',
				icon: 'gauge',
				keys: 'Shift+[',
				run: () => setTempo(tempo - 5),
				off: readonly,
				words: 'tempo speed'
			},
			{
				id: 'much-faster',
				menu: 'Play',
				label: 'Faster by 5 bpm',
				icon: 'gauge',
				keys: 'Shift+]',
				run: () => setTempo(tempo + 5),
				off: readonly,
				words: 'tempo speed'
			},
			...TEMPO_PRESETS.map((one, index): SongCommand => ({
				id: `tempo-${one.bpm}`,
				menu: 'Play',
				label: `${one.label}: ${one.bpm} bpm`,
				icon: 'gauge',
				checked: tempo === one.bpm,
				run: () => setTempo(one.bpm),
				off: readonly,
				divider: index === 0,
				words: 'tempo speed preset'
			})),
			{
				id: 'show-loops',
				menu: 'View',
				label: 'Loops (ready-made pieces)',
				icon: 'layers',
				checked: showLoops && !readonly,
				run: () => (showLoops = !showLoops),
				off: readonly
			},
			{
				id: 'show-knobs',
				menu: 'View',
				label: 'Sound knobs under the song',
				icon: 'settings',
				checked: knobsUnder,
				run: () => setKnobsUnder(!knobsUnder),
				words: 'mixer reverb echo swing volume'
			},
			{
				id: 'tall',
				menu: 'View',
				label: 'Tall tracks',
				icon: 'expand',
				checked: rowTall,
				run: () => (rowTall = !rowTall)
			},
			{
				id: 'zoom-in',
				menu: 'View',
				label: 'Zoom in',
				icon: 'zoom-in',
				run: () => zoomBy(1.25)
			},
			{
				id: 'zoom-out',
				menu: 'View',
				label: 'Zoom out',
				icon: 'zoom-out',
				run: () => zoomBy(0.8)
			},
			{
				id: 'fit',
				menu: 'View',
				label: 'Fit the song to the width',
				icon: 'maximize',
				run: () => (autoFit = true)
			},
			{
				id: 'sheet',
				menu: 'View',
				label: 'Sheet music',
				icon: 'music',
				checked: sheet !== 'off',
				run: () => (sheet = sheet === 'off' ? 'clip' : 'off'),
				off: easy,
				divider: true,
				words: 'notation staff score'
			},
			{
				id: 'roll',
				menu: 'View',
				label: 'Piano roll',
				icon: 'grid-3x3',
				checked: editView === 'roll',
				run: () => (editView = editView === 'roll' ? 'grid' : 'roll'),
				off: easy || lane.kind === 'drums'
			},
			{
				id: 'more-tools',
				menu: 'View',
				label: 'More tools (song sections, chord names ...)',
				icon: 'shapes',
				checked: showMore,
				run: () => (showMore = !showMore)
			},
			{
				id: 'simple',
				menu: 'View',
				label: 'Simple view',
				icon: 'eye-off',
				checked: easy,
				run: () => setEasy(!easy)
			},
			{
				id: 'big',
				menu: 'View',
				label: 'Big buttons',
				icon: 'zoom-in',
				checked: big,
				run: () => setBig(!big)
			},
			{
				id: 'tips',
				menu: 'View',
				label: 'Tips when the pointer rests on something',
				icon: 'lightbulb',
				checked: knobTips.on,
				run: () => knobTips.set(!knobTips.on)
			},
			...(
				[
					['bars', 'Bars'],
					['mirror', 'Mirror'],
					['wave', 'Wave'],
					['rolling', 'Rolling'],
					['off', 'Off']
				] as [ScopeMode, string][]
			).map(([id, label], index): SongCommand => ({
				id: `picture-${id}`,
				menu: 'View',
				label: `Picture of the sound: ${label}`,
				icon: 'audio-lines',
				checked: scopeMode === id,
				run: () => (scopeMode = id),
				divider: index === 0,
				words: 'visualizer scope spectrum'
			})),
			{
				id: 'tour',
				menu: 'Help',
				label: 'Show me around',
				icon: 'graduation-cap',
				run: () => (tour = 0)
			},
			{
				id: 'shortcuts',
				menu: 'Help',
				label: 'Keyboard shortcuts',
				icon: 'keyboard',
				keys: '?',
				run: () => (shortcutsOpen = true)
			}
		];
		return list;
	});
	// The keys added with the tinykeys library, one place for all of them (SONG_BINDINGS). Keys that
	// are for typing are left alone, and so are the keys inside an open menu, list or box.
	$effect(() => {
		const handler = (event: KeyboardEvent, id: string): void => {
			const target = event.target instanceof Element ? event.target : undefined;
			const modified = event.ctrlKey || event.metaKey;
			const typing = target?.closest('input, textarea, select, [contenteditable="true"]');
			const inPopup = target?.closest('[role="menu"], [role="dialog"], [role="listbox"]');
			if (inPopup || (typing && !modified)) return;
			const one = commands.find((command) => command.id === id);
			if (!one || one.off) return;
			event.preventDefault();
			one.run();
		};
		return tinykeys(
			window,
			Object.fromEntries(
				Object.entries(SONG_BINDINGS).map(([binding, id]) => [
					binding,
					(event: KeyboardEvent) => handler(event, id)
				])
			)
		);
	});

	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});

	// ---- the clip grid ----
	// The rows of the grid. A drums lane shows the three main drums and any other drum the clip uses
	// (a button shows the rest). An instrument lane shows the 8 notes of the scale, and any other note
	// the clip uses (a song that was imported can have any note), from high to low.
	type Row = { pitch: number; label: string; colour: string; drum?: string; help?: string };
	const CORE_DRUMS = ['kick', 'snare', 'hihat-closed'];
	let showAllDrums = $state(false);
	let scale = $state<ScaleId>('pentatonic');
	// Moves the 8 rows of the scale up or down by octaves, for an instrument lane
	let octaveShift = $state(0);
	// Moves the grid up or down so that it shows the notes of the bar being edited (a bar that was
	// moved down an octave, or a song that was imported, can be anywhere). It aims for the octave of
	// the middle note, and any note outside the rows is shown as an extra row anyway.
	function showNotes(): void {
		const item = lanes[activeLane];
		const notes = item ? barNotes(item, Math.min(cursor.bar, bars - 1)) : [];
		if (!item || item.kind === 'drums' || notes.length === 0) return;
		const pitches = notes.map((note) => note.pitch).sort((a, b) => a - b);
		const middle = Math.floor(pitches[Math.floor(pitches.length / 2)] / 12) - 1;
		octaveShift = Math.min(2, Math.max(-2, middle - instrumentOf(item.instrument ?? '').octave));
	}
	// The notes the 8 rows of the scale start and end on, like "C4 to C5"
	const gridRange = $derived.by(() => {
		if (lane.kind === 'drums') return '';
		const names = scaleNotes(instrumentOf(lane.instrument ?? '').octave + octaveShift, scale);
		return `${names[0]} to ${names[names.length - 1]}`;
	});
	// How long a new note lasts, in steps
	const LENGTHS = [1, 2, 4, 8];
	let noteLength = $state(2);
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
	// One colour for each lane, so a lane is the same colour on the timeline and in its clip
	const LANE_COLOURS = [
		'var(--cat-me)',
		'var(--cat-mentor)',
		'var(--cat-make)',
		'var(--cat-learn)',
		'var(--cat-club)',
		'var(--cat-sessions)'
	];
	const laneColour = (index: number): string => LANE_COLOURS[index % LANE_COLOURS.length];

	const rows = $derived.by<Row[]>(() => {
		const used = editNotes.map((note) => note.pitch);
		if (lane.kind === 'drums') {
			// The drums of the track's kit show (the three main ones for "All sounds"), and any other
			// drum the clip already uses
			const shown = lane.kit ? kitOf(lane.kit).drums : CORE_DRUMS;
			return DRUMS.filter(
				(drum) => showAllDrums || shown.includes(drum.id) || used.includes(DRUM_NOTES[drum.id])
			).map((drum) => ({
				pitch: DRUM_NOTES[drum.id],
				label: drum.label,
				colour: DRUM_COLOURS[drum.id] ?? 'var(--primary)',
				drum: drum.id,
				help: drum.help
			}));
		}
		const octave = instrumentOf(lane.instrument ?? '').octave + octaveShift;
		const wanted = [
			...used,
			...scaleNotes(octave, scale).flatMap((name) => midiNumber(name) ?? [])
		];
		return wanted
			.filter((pitch, index) => wanted.indexOf(pitch) === index)
			.sort((a, b) => b - a)
			.map((pitch, index) => ({
				pitch,
				label: noteName(pitch),
				colour: NOTE_COLOURS[index % NOTE_COLOURS.length]
			}));
	});
	// The piano roll: another way to edit a tune bar. It shows every note between the lowest and the
	// highest of the grid's rows, and at least an octave.
	// Easy mode (see below) hides the views for learning more
	let easy = $state(false);
	let editView = $state<'grid' | 'roll'>('grid');
	const showRoll = $derived(!easy && editView === 'roll' && lane.kind === 'instrument');
	const rollRange = $derived.by(() => {
		const found = rows.map((row) => row.pitch);
		let low = Math.min(...found, 60);
		let high = Math.max(...found, 60);
		while (high - low < 11) {
			if (low > 24) low -= 1;
			if (high - low < 11) high += 1;
		}
		return { low, high };
	});
	const rollRoom = (): boolean => {
		if (editNotes.length >= editLimit) {
			notice = editClip
				? `A clip can have up to ${MAX_CLIP_NOTES} notes.`
				: `A bar can have up to ${MAX_BAR_NOTES} notes.`;
			return false;
		}
		notice = '';
		return roomFor(1, 0);
	};
	const hiddenDrums = $derived(lane.kind === 'drums' ? DRUMS.length - rows.length : 0);
	// Where each note starts, and the squares a long note covers after its start
	const starts = $derived(new Map(editNotes.map((note) => [`${note.step}:${note.pitch}`, note])));
	const covers = $derived.by(() => {
		const found: Record<string, SongNote> = {};
		for (const note of editNotes)
			for (let at = note.step + 1; at < Math.min(editSteps, note.step + note.length); at += 1)
				found[`${at}:${note.pitch}`] = note;
		return found;
	});
	const columns = $derived(Array.from({ length: editSteps }, (_, index) => index));
	// A little extra space before steps 5, 9 and 13, so the beats of four steps can be seen
	const barGap = (column: number): string =>
		column > 0 && column % STEPS === 0 ? 'ml-5' : column > 0 && column % 4 === 0 ? 'ml-2' : '';
	const popMoves = $derived(motion.allowed('screens'));

	// Switches one square on or off. A note you switch on is played, if `hear` is set.
	function setPad(row: Row, column: number, value: boolean, hear: boolean): void {
		if (readonly) return;
		const key = `${column}:${row.pitch}`;
		if (value) {
			if (starts.has(key) || covers[key] !== undefined) return;
			if (editNotes.length >= editLimit) {
				notice = editClip
					? `A clip can have up to ${MAX_CLIP_NOTES} notes.`
					: `A bar can have up to ${MAX_BAR_NOTES} notes.`;
				return;
			}
			if (!roomFor(1, 0)) return;
			notice = '';
			// A new note stops where the next note of the same pitch starts
			let length = lane.kind === 'drums' ? 1 : Math.min(noteLength, STEPS - column);
			for (let at = column + 1; at < column + length; at += 1)
				if (starts.has(`${at}:${row.pitch}`)) length = at - column;
			editBar((notes) =>
				notes.push({ step: column, pitch: row.pitch, length, velocity: defaultVelocity })
			);
			if (hear) void preview(row);
		} else {
			const hit = starts.get(key) ?? covers[key];
			if (!hit) return;
			editBar((notes) => {
				const index = notes.findIndex((note) => note.step === hit.step && note.pitch === hit.pitch);
				if (index >= 0) notes.splice(index, 1);
			});
		}
	}
	// ---- one drum of a drums track: volume, mute and rhythms ----
	// Sets how loud one drum of the track being edited is (100 is the usual)
	function setDrumLevel(id: string, level: number): void {
		if (readonly || lane.kind !== 'drums') return;
		const levels = { ...lane.drumLevels };
		if (level >= 100) delete levels[id];
		else levels[id] = level;
		if (Object.keys(levels).length === 0) delete lane.drumLevels;
		else lane.drumLevels = levels;
	}
	// Gives a drum these steps in the bar being edited (and in every bar of a clip being edited), in
	// place of the notes it had there
	function setRowSteps(row: Row, steps: number[]): void {
		if (readonly) return;
		const had = editNotes.filter((note) => note.pitch === row.pitch).length;
		const total = editNotes.length - had + steps.length;
		if (total > editLimit) {
			notice = editClip
				? `A clip can have up to ${MAX_CLIP_NOTES} notes.`
				: `A bar can have up to ${MAX_BAR_NOTES} notes.`;
			return;
		}
		if (!roomFor(steps.length, had)) return;
		notice = '';
		editBar((notes) => {
			for (let index = notes.length - 1; index >= 0; index -= 1)
				if (notes[index].pitch === row.pitch) notes.splice(index, 1);
			for (const step of steps)
				notes.push({ step, pitch: row.pitch, length: 1, velocity: defaultVelocity });
		});
		if (steps.length > 0) void preview(row);
	}
	// The same pattern in every bar being edited
	const everyBar = (pattern: number[]): number[] =>
		Array.from({ length: Math.round(editSteps / STEPS) }, (_, bar) => bar).flatMap((bar) =>
			pattern.map((step) => bar * STEPS + step)
		);
	const LEVEL_CHOICES: [string, number][] = [
		['Usual volume', 100],
		['Quieter', 70],
		['Much quieter', 40]
	];
	// The menu of one drum: its volume, silencing it, and rhythms for it
	function openDrumMenu(event: MouseEvent, row: Row): void {
		const id = row.drum;
		if (!id) return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const key = `${activeLane}:${id}`;
		const current = lane.drumLevels?.[id] ?? 100;
		openOwnMenu(box.left, box.bottom + 4, `Menu for ${row.label}`, [
			{ heading: row.label },
			{
				label: drumMuted[key] ? 'Let it sound again' : 'Silence it while I listen',
				action: () => (drumMuted[key] = !drumMuted[key])
			},
			'separator',
			{ heading: 'How loud it is' },
			...LEVEL_CHOICES.map(([label, level]): MenuEntry => ({
				label,
				icon: current === level ? 'check' : undefined,
				action: () => setDrumLevel(id, level),
				off: readonly
			})),
			'separator',
			{ heading: 'A rhythm for it in this bar' },
			...[2, 3, 4, 5, 6, 8].map((hits): MenuEntry => ({
				label: `${hits} hits, evenly spaced`,
				action: () => setRowSteps(row, everyBar(evenRhythm(hits, STEPS))),
				off: readonly
			})),
			{
				label: 'Surprise me',
				action: () =>
					setRowSteps(
						row,
						everyBar(
							evenRhythm(
								2 + Math.floor(Math.random() * 6),
								STEPS,
								Math.floor(Math.random() * STEPS)
							)
						)
					),
				off: readonly
			},
			{
				label: 'Clear this drum in this bar',
				icon: 'x',
				action: () => setRowSteps(row, []),
				off: readonly || !editNotes.some((note) => note.pitch === row.pitch)
			}
		]);
	}
	// Changes the notes of the bar being edited: `change` gets a copy of them to change, and the copy
	// goes back into the song (into the clip that has this bar in it)
	function editBar(change: (notes: SongNote[]) => void): void {
		if (readonly) return;
		const notes = copy(editNotes);
		change(notes);
		notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
		setEditNotes(notes);
	}
	// Painting: press on a square and drag over others to switch them the same way
	let paint = $state<boolean>();
	function padDown(event: PointerEvent, row: Row, column: number, on: boolean): void {
		if (event.button !== 0) return;
		paint = !on;
		setPad(row, column, !on, true);
	}
	function padEnter(event: PointerEvent, row: Row, column: number, on: boolean): void {
		if (paint === undefined || event.buttons !== 1 || on === paint) return;
		setPad(row, column, paint, false);
	}
	// Plays one note or drum, so you can hear a square as it is switched on
	async function preview(row: Row): Promise<void> {
		if (!playing && !(await loadEngine())) return;
		if (!engine) return;
		await engine.tone.start();
		applyEffects();
		if (row.drum) drumPlayers[activeLane]?.player(row.drum).start();
		else if (samplers[activeLane]?.loaded)
			samplers[activeLane]?.triggerAttackRelease(noteName(row.pitch), '8n');
	}
	// The playing step, but only while the bar that sounds is the bar being edited (or in bar mode)
	const here = $derived.by(() => {
		if (current < 0) return -1;
		const bar = loopClip ? barNumber : playingBar;
		if (!editClip) return bar === barNumber ? current : -1;
		const at = bar * STEPS + current;
		if (at < editClip.start || at >= clipEnd(editClip)) return -1;
		return localStep(editClip, at) ?? -1;
	});

	// The arrow keys move between the squares and Space or Enter switches one
	let focusRow = $state(0);
	let focusColumn = $state(0);
	let gridElement = $state<HTMLElement>();
	function arrow(event: KeyboardEvent): void {
		const moves: Record<string, [number, number]> = {
			ArrowUp: [-1, 0],
			ArrowDown: [1, 0],
			ArrowLeft: [0, -1],
			ArrowRight: [0, 1]
		};
		// Delete (or Backspace) takes out the note on the square that has the focus
		if (event.key === 'Delete' || event.key === 'Backspace') {
			const pad =
				event.target instanceof Element ? event.target.closest<HTMLElement>('[data-row]') : null;
			const row = pad ? rows[Number(pad.dataset.row)] : undefined;
			if (pad && row) {
				event.preventDefault();
				setPad(row, Number(pad.dataset.column), false, false);
			}
			return;
		}
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		focusRow = Math.min(rows.length - 1, Math.max(0, focusRow + move[0]));
		focusColumn = Math.min(editSteps - 1, Math.max(0, focusColumn + move[1]));
		gridElement
			?.querySelector<HTMLElement>(`[data-row="${focusRow}"][data-column="${focusColumn}"]`)
			?.focus();
	}

	// ---- the right-click menu of the clip grid ----
	// The square the menu is for (set when the pointer goes down on one, or the menu is asked for)
	let padTarget = $state<{ row: number; column: number }>();
	function aimPad(event: Event): boolean {
		const under = event.target;
		if (!(under instanceof Element)) return false;
		const pad = under.closest<HTMLElement>('[data-row]');
		if (!pad) return false;
		padTarget = { row: Number(pad.dataset.row), column: Number(pad.dataset.column) };
		return true;
	}
	// Changes how long a note lasts (it stops where the next note of the same pitch starts)
	function setNoteLength(note: SongNote, wanted: number): void {
		if (readonly) return;
		let length = Math.min(wanted, editSteps - note.step);
		for (let at = note.step + 1; at < note.step + length; at += 1)
			if (starts.has(`${at}:${note.pitch}`)) length = at - note.step;
		editBar((notes) => {
			const found = notes.find((one) => one.step === note.step && one.pitch === note.pitch);
			if (found) found.length = length;
		});
	}
	const padMenu = $derived.by((): MenuEntry[] => {
		const target = padTarget;
		const row = target ? rows[target.row] : undefined;
		if (!target || !row) return [];
		const key = `${target.column}:${row.pitch}`;
		const note = starts.get(key) ?? covers[key];
		const entries: MenuEntry[] = [];
		if (note) {
			entries.push({
				label: 'Remove this note',
				icon: 'x',
				key: 'Delete',
				action: () => setPad(row, target.column, false, false),
				off: readonly
			});
			if (lane.kind === 'instrument') {
				entries.push({ heading: 'How long this note lasts' });
				for (const length of LENGTHS)
					entries.push({
						label: `${length} ${length === 1 ? 'step' : 'steps'}`,
						action: () => setNoteLength(note, length),
						off: readonly || note.length === length
					});
			}
		} else {
			entries.push({
				label: 'Add a note here',
				icon: 'plus',
				action: () => setPad(row, target.column, true, true),
				off: readonly
			});
		}
		entries.push(
			'separator',
			{
				label: 'Empty this bar',
				icon: 'x',
				action: () => emptyBar(activeLane, barNumber),
				off: readonly || barView.length === 0
			},
			{ heading: 'Change this bar' }
		);
		for (const change of CHANGES) {
			if (change.tune && lane.kind === 'drums') continue;
			entries.push({
				label: change.label,
				icon: change.icon,
				action: () => changeBar(activeLane, barNumber, change.change),
				off: readonly || barView.length === 0
			});
		}
		return entries;
	});

	// ---- easy mode and the tour ----
	// Easy mode hides the views for learning more (parts, chords, sheet music, the piano roll and the
	// list of changes), so a new member sees only the timeline and the grid. It is remembered in this
	// browser only.
	$effect(() => {
		try {
			easy = localStorage.getItem('song-forge-easy') === '1';
			big = localStorage.getItem('song-forge-big') === '1';
			knobsUnder = localStorage.getItem('song-forge-knobs') !== '0';
			const volume = Number(localStorage.getItem('song-forge-master'));
			if (localStorage.getItem('song-forge-master') !== null && volume >= 0 && volume <= 100)
				masterVolume = Math.round(volume);
			const picture = localStorage.getItem('song-forge-scope');
			if (picture && ['bars', 'mirror', 'wave', 'rolling', 'off'].includes(picture))
				scopeMode = picture as ScopeMode;
		} catch {
			// Storage can be blocked; easy mode then lasts until the page is closed
		}
	});
	function setBig(value: boolean): void {
		big = value;
		if (value) setEasy(true);
		try {
			localStorage.setItem('song-forge-big', value ? '1' : '0');
		} catch {
			// not remembered
		}
	}
	// Starts the song again from one of the ready-made songs
	function applyTemplate(id: string): void {
		const made = SONG_TEMPLATES.find((one) => one.id === id)?.build();
		if (readonly || !made) return;
		stop();
		applySong(made);
		muted = {};
		soloed = {};
		drumMuted = {};
		clearLoop();
		startBar = 0;
		select(
			Math.max(
				0,
				lanes.findIndex((item) => item.kind === 'instrument')
			),
			0
		);
	}
	function setEasy(value: boolean): void {
		easy = value;
		if (value) {
			sheet = 'off';
			editView = 'grid';
		}
		try {
			localStorage.setItem('song-forge-easy', value ? '1' : '0');
		} catch {
			// not remembered
		}
	}
	// "Teach me": a few stops that point at a part of the editor and say what it is for
	type TourStop = { target: string; title: string; text: string; advanced?: boolean };
	const TOUR: TourStop[] = [
		{
			target: 'menubar',
			title: 'The menus',
			text: 'File, Edit, Track, Play, View and Help hold everything Song Maker can do, with the keys beside each one. Most music programs have the same menus. Ctrl+K searches them all.'
		},
		{
			target: 'console',
			title: 'The transport bar',
			text: 'Play and stop are here, with where the song is, the key, undo, import, download and Save.'
		},
		{
			target: 'speed',
			title: 'Speed',
			text: 'Type the speed in beats per minute, press the arrow or right-click for quick speeds (ballad, hip-hop, pop, house), or press Tap in time with a beat.'
		},
		{
			target: 'volume',
			title: 'Listening volume',
			text: 'This is for your speakers only. It is not saved in the song or in the downloads. The Volume knob below is part of the song.'
		},
		{
			target: 'knobs',
			title: 'Sound knobs',
			text: 'Swing, volume, reverb, echo, muffle and crunch change how the whole song sounds, and they are saved with it. View, then Sound knobs, hides or shows them.'
		},
		{
			target: 'loops',
			title: 'Loops',
			text: 'Ready-made pieces: drums, bass, chords and tunes that all fit together. Press one and it goes on a track and plays. Or drag it onto a track.'
		},
		{
			target: 'timeline',
			title: 'The timeline',
			text: 'Each row is a track: drums or an instrument. Each box is one bar. Press a bar to pick it, Shift-click to pick several, and drag them onto other bars to copy them. Hold Alt to move instead.'
		},
		{
			target: 'sections',
			title: 'Song sections',
			text: 'Give bars a name like Verse or Chorus. Drag a section onto a bar to repeat it there.',
			advanced: true
		},
		{
			target: 'chords',
			title: 'Chord names',
			text: 'Press a bar here to choose its chord. The chord can then be stamped into a tune track as notes.',
			advanced: true
		},
		{
			target: 'grid',
			title: 'The grid',
			text: 'This is the bar you picked. Each square is a sixteenth of the bar, and a row is a note or a drum. Press a square to switch a note on.'
		},
		{
			target: 'parts',
			title: 'Key, song sections and chord names',
			text: 'Choose the key of the song, make a section from the picked bars, suggest chords, or fill a bar with its chord.',
			advanced: true
		},
		{
			target: 'sheet',
			title: 'Sheet music',
			text: 'The same song written as sheet music. A line moves along while it plays and the notes that sound light up. Press a bar to pick it.',
			advanced: true
		}
	];
	const tourStops = $derived(
		TOUR.filter((stop) => (!easy || !stop.advanced) && !(readonly && stop.target === 'loops'))
	);
	let tour = $state(-1);
	// The tour points at things that may be hidden, so it opens them
	$effect(() => {
		if (tour < 0) return;
		showMore = true;
		editing = true;
		if (!readonly) showLoops = true;
	});
	const tourStop = $derived(tour >= 0 ? tourStops[tour] : undefined);
	const RING = ['ring-4', 'ring-primary', 'ring-offset-2', 'ring-offset-background'];
	$effect(() => {
		const stop = tourStop;
		if (!stop) return;
		const element = document.querySelector(`[data-tour="${stop.target}"]`);
		if (!element) return;
		element.classList.add(...RING);
		element.scrollIntoView({
			block: 'center',
			behavior: motion.allowed('screens') ? 'smooth' : 'auto'
		});
		return () => element.classList.remove(...RING);
	});

	// ---- sheet music ----
	// What the sheet music shows: nothing, the bar being edited, or every lane that has notes
	let sheet = $state<'off' | 'clip' | 'song'>('off');
	// Writing notes by pressing the staff (only for the clip being edited), with the note value and
	// the sharp or flat that a press uses
	let sheetWrite = $state(false);
	let noteValue = $state<NoteValueId>('q');
	let dotted = $state(false);
	// Writing a rest (a stretch of silence) in place of a note
	let sheetRest = $state(false);
	let accidental = $state<Accidental>('auto');
	let sheetNote = $state('');
	// While writing the clef stays the same: the bass clef for low instruments, percussion for drums
	const writeClef = $derived<Clef>(
		lane.kind === 'drums'
			? 'percussion'
			: instrumentOf(lane.instrument ?? '').octave <= 2
				? 'bass'
				: 'treble'
	);
	const NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
	// A press on the staff puts a note there (or takes away the note that is already there)
	function writeOnSheet(hit: { bar: number; step: number; position: number }): void {
		if (readonly || sheet !== 'clip') return;
		const drums = lane.kind === 'drums';
		const clef = writeClef;
		const pitch = drums
			? drumAtPosition(hit.position)
			: pitchAtPosition(clef, hit.position, key, accidental);
		const at = (editClip ? hit.bar * STEPS : 0) + hit.step;
		if (pitch === undefined || at >= editSteps) return;
		notice = '';
		if (sheetRest) {
			// A rest: the notes that start in this stretch go, and a note running into it is cut short
			const span = Math.max(1, Math.min(stepsOf(noteValue, dotted), editSteps - at));
			const left = restOn(editNotes, at, span);
			if (
				left.length === editNotes.length &&
				left.every((note, i) => note.length === editNotes[i].length)
			) {
				sheetNote = 'Nothing sounds there, so the rest is already written.';
				return;
			}
			if (setEditNotes(left)) sheetNote = 'Wrote a rest.';
			return;
		}
		const found = editNotes.findIndex((note) => note.step === at && note.pitch === pitch);
		if (found >= 0) {
			if (
				setEditNotes(editNotes.filter((_, index) => index !== found).map((note) => ({ ...note })))
			)
				sheetNote = 'Took the note away.';
			return;
		}
		const length = drums ? 1 : Math.max(1, Math.min(stepsOf(noteValue, dotted), editSteps - at));
		if (
			!setEditNotes([
				...editNotes.map((note) => ({ ...note })),
				{ step: at, pitch, length, velocity: 90 }
			])
		)
			return;
		sheetNote = drums
			? 'Added a drum hit.'
			: `Added ${NAMES_SHARP[pitch % 12]}${Math.floor(pitch / 12) - 1}.`;
		const drum = drums ? drumForPitch(pitch) : undefined;
		void preview({ pitch, label: '', colour: '', ...(drum ? { drum } : {}) });
	}
	const sheetStaves = $derived.by((): SheetStaff[] => {
		if (sheet === 'off') return [];
		const plain = (notes: SongNote[]): SongNote[] => notes.map((note) => ({ ...note }));
		if (sheet === 'clip')
			return editNotes.length > 0 || sheetWrite
				? [
						{
							label: editClip ? `${laneName(activeLane)}, clip` : barName(activeLane, barNumber),
							drums: lane.kind === 'drums',
							bars: editClip
								? lane.kind === 'drums'
									? clipBars(editClip).map(plain)
									: splitIntoBars(editClip.notes, editClip.bars)
								: [plain(barView)],
							// While writing, the clef stays the same: low instruments (the bass) get the bass
							// clef and the rest the treble clef
							...(sheetWrite ? { clef: writeClef } : {})
						}
					]
				: [];
		return lanes
			.map((item, index) => ({
				label: laneName(index),
				drums: item.kind === 'drums',
				lane: index,
				bars:
					item.kind === 'drums'
						? Array.from({ length: bars }, (_, bar) => barNotes(item, bar))
						: splitIntoBars(laneNotes(item, bars), bars)
			}))
			.filter((staff) => staff.bars.some((notes) => notes.length > 0));
	});
	// Extras for the sheet: the key, tempo, chord names and dynamics (the song view has them all)
	const sheetOptions = $derived<SheetOptions>(
		sheet === 'song' ? { key, tempo, chords, dynamics: true } : { key, tempo, dynamics: true }
	);
	// Where the song is playing, in the bars the sheet shows
	const sheetPlaying = $derived(
		current < 0 || playingBar < 0
			? undefined
			: sheet === 'song'
				? { bar: playingBar, step: current }
				: here >= 0
					? { bar: 0, step: here }
					: undefined
	);
	const sheetDescription = $derived(
		sheet === 'clip'
			? `Sheet music of ${barName(activeLane, barNumber)}, ${barView.length} notes.`
			: `Sheet music of the whole song: ${sheetStaves.length} tracks over ${bars} bars.`
	);

	const EFFECT_COLOURS: Record<string, string> = {
		volume: 'var(--cat-yellow)',
		reverb: 'var(--cat-learn)',
		echo: 'var(--cat-club)',
		filter: 'var(--cat-sessions)',
		crunch: 'var(--cat-mentor)'
	};
	const meterColours = $derived([...lanes.map((_, index) => laneColour(index)), 'var(--primary)']);
</script>

{#if (drag?.moved || ghost || laneDrag) && true}
	{@const point = drag?.moved ? drag : laneDrag ? laneDrag : ghost}
	{#if point}
		<div
			bind:this={ghostElement}
			aria-hidden="true"
			class="pointer-events-none fixed z-50 rounded-lg border-2 border-primary bg-card/95 px-3 py-1.5 text-xs font-bold shadow-lg"
			style:left="{point.x + 10}px"
			style:top="{point.y + 10}px"
			style:color="color-mix(in oklab, {ghost?.colour ??
				(drag ? laneColour(drag.rect.lane1) : laneColour(laneDrag?.from ?? 0))} 55%, var(--foreground))"
		>
			{#if drag?.moved}{dragText}{:else if laneDrag}{laneName(
					laneDrag.from
				)}{:else if ghost}{ghost.text}{/if}
		</div>
	{/if}
{/if}

{#if tourStop}
	<div
		role="dialog"
		aria-label="Teach me"
		aria-live="polite"
		class="fixed inset-x-0 bottom-4 z-50 mx-auto w-[min(28rem,calc(100%-2rem))] space-y-2 rounded-2xl border-2 border-primary bg-card p-4 text-card-foreground shadow-2xl"
	>
		<p class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
			Step {tour + 1} of {tourStops.length}
		</p>
		<p class="font-semibold">{tourStop.title}</p>
		<p class="text-sm">{tourStop.text}</p>
		<div class="flex items-center justify-between gap-2">
			<button
				type="button"
				onclick={() => (tour = -1)}
				class="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				Close (Esc)
			</button>
			<span class="flex gap-1.5">
				<button
					type="button"
					disabled={tour === 0}
					onclick={() => (tour -= 1)}
					class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
				>
					Back
				</button>
				<button
					type="button"
					onclick={() => (tour = tour + 1 >= tourStops.length ? -1 : tour + 1)}
					class="h-8 rounded-full border-2 border-primary bg-primary px-3 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
				>
					{tour + 1 >= tourStops.length ? 'Done' : 'Next'}
				</button>
			</span>
		</div>
	</div>
{/if}

<svelte:window
	onpointerup={pointerUp}
	onpointercancel={pointerUp}
	onpointermove={pointerMove}
	onkeydown={keydown}
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (dirty) event.preventDefault();
	}}
/>

<!-- A button with a picture and a word. It stays pressed while it is on. On a narrow screen only the picture shows. -->
{#snippet pill(
	tip: string,
	label: string,
	icon: IconName,
	action: () => void,
	on: boolean,
	off = false
)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-label="{label}. {tip}"
					aria-pressed={on}
					disabled={off}
					onclick={action}
					class="flex h-9 items-center gap-1.5 rounded-full border-2 px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50 {on
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-muted-foreground/40 hover:border-primary hover:bg-muted'}"
				>
					<SetIcon name={icon} class="size-4" />
					<span class="max-lg:sr-only">{label}</span>
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content class="max-w-60">{tip}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

<!-- A small round button with a tooltip, for the buttons that are only a picture -->
{#snippet iconButton(
	label: string,
	icon: IconName,
	action: () => void,
	off = false,
	anyone = false
)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-label={label}
					disabled={(readonly && !anyone) || off}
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

<!-- A small text button with a tooltip -->
{#snippet textButton(label: string, text: string, action: () => void, off = false, on = false)}
	<Tooltip.Root disabled={!knobTips.on}>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-pressed={on}
					disabled={off}
					onclick={action}
					class="h-8 rounded-full border-2 px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50 {on
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-muted-foreground/40 hover:border-primary'}"
				>
					{text}
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content class="max-w-60">{label}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

{#snippet soundKnobs()}
	<Knob
		bind:value={swing}
		min={0}
		max={SWING_MAX}
		label="Swing"
		shown="{swing}%"
		colour="var(--cat-me)"
		help="Delays every second step to make the song bounce, like a shuffle. 0 is perfectly even."
		reset={0}
		onchange={audition}
	/>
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
{/snippet}

<!-- One square of the clip grid -->
{#snippet cell(row: Row, rowIndex: number, column: number)}
	{@const start = starts.has(`${column}:${row.pitch}`)}
	{@const tail = covers[`${column}:${row.pitch}`] !== undefined}
	<button
		type="button"
		data-row={rowIndex}
		data-column={column}
		aria-pressed={start || tail}
		aria-label="{row.label}, step {column + 1}"
		tabindex={rowIndex === Math.min(focusRow, rows.length - 1) && column === focusColumn ? 0 : -1}
		onfocus={() => {
			focusRow = rowIndex;
			focusColumn = column;
		}}
		onpointerdown={(event) => padDown(event, row, column, start || tail)}
		onpointerenter={(event) => padEnter(event, row, column, start || tail)}
		onclick={(event) => {
			// A mouse or finger is handled on pointer down; this is for the keyboard (Space or Enter)
			if (event.detail === 0) setPad(row, column, !(start || tail), true);
		}}
		style:--pad={row.colour}
		style:min-width={editSteps > STEPS ? '1.6rem' : undefined}
		class="pad h-6 min-w-0 flex-1 touch-none border-2 transition-all duration-100 outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {barGap(
			column
		)} {tail ? 'rounded-none border-x-0' : 'rounded-md'} {start
			? 'pad-on border-transparent'
			: tail
				? 'pad-tail border-transparent'
				: column === here
					? 'border-primary/50 bg-primary/25'
					: 'border-muted-foreground/25 bg-muted hover:border-primary/70'}"
		class:pad-pop={start && popMoves}
		class:pad-hit={(start || tail) && column === here && popMoves}
	></button>
{/snippet}

<Tooltip.Provider delayDuration={200}>
	<div
		class="space-y-3"
		class:forge-big={big}
		use:ownMenu={{ label: 'Song menu', entries: toolMenu }}
		role="presentation"
		ondragover={dragOver}
		ondragleave={(event) => {
			if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dropping = false;
		}}
		ondrop={dropFile}
	>
		<OwnMenu />
		<Toaster
			theme={look.mode === 'night' ? 'dark' : 'light'}
			position="bottom-right"
			closeButton
			toastOptions={{
				classes: {
					toast: '!rounded-xl !border-2 !border-primary/60 !bg-background !text-foreground',
					actionButton: '!bg-primary !text-primary-foreground'
				}
			}}
		/>
		<SongPalette bind:open={paletteOpen} {commands} />
		<SongShortcuts bind:open={shortcutsOpen} {commands} />
		{#if dropping}
			<!-- Shown while a file is dragged over the tool -->
			<div
				class="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-primary/15 p-6"
				aria-hidden="true"
			>
				<div
					class="flex items-center gap-3 rounded-2xl border-4 border-dashed border-primary bg-background px-8 py-6 text-lg font-bold shadow-xl"
				>
					<SetIcon name="upload" class="size-8 text-primary" />
					Drop a MIDI file (.mid) to bring it in
				</div>
			</div>
		{/if}
		<SongMenuBar {commands} onsearch={() => (paletteOpen = true)} />
		{#if ask}
			<!-- A question before something big -->
			<div
				class="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
				role="presentation"
				onkeydown={(event) => {
					if (event.key === 'Escape') ask = undefined;
				}}
			>
				<div
					role="alertdialog"
					aria-modal="true"
					aria-label={ask.title}
					class="w-full max-w-md space-y-3 rounded-2xl border-2 bg-background p-4 shadow-xl {ask.danger
						? 'border-destructive'
						: 'border-primary'}"
				>
					<h3 class="text-lg font-bold">{ask.title}</h3>
					<p class="text-sm">{ask.text}</p>
					<div class="flex justify-end gap-2">
						<button
							type="button"
							use:focusFirst
							onclick={() => (ask = undefined)}
							class="h-9 rounded-full border-2 border-muted-foreground/40 px-4 text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
						>
							Cancel
						</button>
						<button
							type="button"
							onclick={() => {
								const run = ask?.run;
								ask = undefined;
								run?.();
							}}
							class="h-9 rounded-full px-4 text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {ask.danger
								? 'bg-destructive text-white'
								: 'bg-primary text-primary-foreground'}"
						>
							{ask.yes}
						</button>
					</div>
				</div>
			</div>
		{/if}
		<!-- The transport bar: play, where the song is, the speed, and the few things used all the time -->
		<Card class="p-2" data-tour="console">
			<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
				<div class="flex items-center gap-2" role="group" aria-label="Play">
					{@render iconButton(
						'Back to the first bar (Home)',
						'arrow-left',
						() => {
							void playFrom(0);
							timelineElement?.scrollTo({ left: 0 });
						},
						loading,
						true
					)}
					<Tooltip.Root disabled={!knobTips.on}>
						<Tooltip.Trigger>
							{#snippet child({ props })}<button
									{...props}
									type="button"
									onclick={togglePlay}
									disabled={loading}
									aria-label={playing ? 'Stop' : 'Play'}
									class="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-primary/50 active:scale-95 disabled:opacity-60"
								>
									{#if loading}
										<span class="text-sm font-bold">…</span>
									{:else if playing}
										<SetIcon name="square" class="size-5" />
									{:else}
										<SetIcon name="play" class="size-6" />
									{/if}
								</button>{/snippet}
						</Tooltip.Trigger><Tooltip.Content class="max-w-60">
							Play or stop the song. It loops: all the bars, just the bars you picked, or only the
							bar you are editing.
						</Tooltip.Content>
					</Tooltip.Root>
				</div>

				<!-- The clock: which bar, and how far into the song in minutes and seconds -->
				<div
					role="timer"
					aria-label="Where the song is: bar {clock.bar} of {bars}, beat {clock.beat}"
					title="Bar {clock.bar} of {bars}, {clock.time} into the song"
					class="rounded-lg border border-muted-foreground/30 bg-muted px-3 py-1.5 font-mono text-sm font-bold tabular-nums"
				>
					Bar {clock.bar}
					<span class="ml-1 font-normal text-muted-foreground">· Beat {clock.beat}</span>
				</div>

				<!-- The speed: type it, press the dial or right-click for quick choices, or tap the beat -->
				<div
					class="flex flex-wrap items-center gap-1.5"
					role="group"
					aria-label="Speed"
					data-tour="speed"
				>
					<label class="flex items-center gap-1.5 text-sm font-semibold">
						<SetIcon name="gauge" class="size-4 text-primary" />
						Speed
						<input
							type="number"
							min={TEMPO_MIN}
							max={TEMPO_MAX}
							step="1"
							value={tempo}
							disabled={readonly}
							title="How fast the song plays, in beats per minute (bpm). Higher is faster. Right-click for quick choices."
							onchange={(event) => {
								const wanted = Math.round(Number(event.currentTarget.value));
								if (Number.isFinite(wanted)) setTempo(wanted);
								event.currentTarget.value = String(tempo);
								void audition();
							}}
							oncontextmenu={(event) => {
								event.preventDefault();
								openOwnMenu(event.clientX, event.clientY, 'Speed', tempoMenu());
							}}
							class="h-9 w-[4.5rem] rounded-lg border-2 border-muted-foreground/40 bg-background px-2 text-center text-sm font-bold outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
						/>
						<span class="text-xs font-normal text-muted-foreground">bpm</span>
					</label>
					<button
						type="button"
						aria-label="Quick speeds: ballad, hip-hop, pop, house ..."
						title="Quick speeds: ballad, hip-hop, pop, house ..."
						onclick={openTempoMenu}
						disabled={readonly}
						class="grid size-9 place-items-center rounded-full border-2 border-muted-foreground/40 transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
					>
						<SetIcon name="chevron-down" class="size-4" />
					</button>
					{@render pill(
						'Tap the beat on this button (or press T) and the speed follows.',
						'Tap',
						'gauge',
						tapTempo,
						false,
						readonly
					)}
				</div>

				<!-- The key and the time: how many beats in a bar (always four for now) -->
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<button
								{...props}
								type="button"
								onclick={openKeyMenu}
								aria-label="Key of the song: {key} major, four beats in a bar. Press to change the key."
								class="flex h-9 items-center gap-1.5 rounded-full border-2 border-muted-foreground/40 px-3 text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
							>
								<SetIcon name="music" class="size-4 text-primary" />
								{key} major
								<span class="font-normal text-muted-foreground">· 4/4</span>
							</button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content class="max-w-60">
						The key is the family of notes the song is in. 4/4 means four beats in every bar. Press
						to change the key.
					</Tooltip.Content>
				</Tooltip.Root>

				<div
					class="flex items-center gap-1.5"
					role="group"
					aria-label="Helpers"
					data-tour="helpers"
				>
					{@render pill(
						'Loop: the song starts again at the end. Turn it off and it plays once and stops (L).',
						'Loop',
						'repeat',
						() => (loopSong = !loopSong),
						loopSong
					)}
					{@render pill(
						'Click: a tick on every beat while the song plays (C).',
						'Click',
						'clock',
						() => (metronome = !metronome),
						metronome
					)}
					{@render pill(
						'Count in: one bar of ticks before the song starts, to get ready.',
						'Count in',
						'alarm-clock',
						() => (countIn = !countIn),
						countIn
					)}
				</div>

				<MasterVolume bind:value={masterVolume} bind:muted={masterMuted} />

				<!-- The picture of the sound, when there is room for it -->
				<div class="hidden items-center gap-2 xl:flex">
					<SongScope
						active={playing}
						bind:mode={scopeMode}
						getWave={() => latest(engine?.wave)}
						getBars={() => latest(engine?.spectrum)}
					/>
					<LevelMeters active={playing} getLevels={meterLevels} colours={meterColours} />
				</div>

				<span class="ml-auto flex flex-wrap items-center gap-2">
					{#if !readonly}
						<button
							type="button"
							aria-pressed={showLoops}
							onclick={() => (showLoops = !showLoops)}
							class="flex h-9 items-center gap-1.5 rounded-full border-2 px-3 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {showLoops
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-muted-foreground/40 hover:border-primary'}"
						>
							<SetIcon name="layers" class="size-4" />
							Loops
						</button>
					{/if}
					{@render iconButton('Undo (Ctrl+Z)', 'undo-2', undo, history.undoCount === 0)}
					{@render iconButton('Redo (Ctrl+Y)', 'redo-2', redo, history.redoCount === 0)}
					{#if !readonly}
						{@render iconButton(
							'Clear the whole song (asks first, and can be undone)',
							'trash-2',
							askClearSong,
							songNotes === 0
						)}
					{/if}
					{#if !readonly}
						{@render pill(
							'Bring in a MIDI file (.mid) from another music program. You can also drop one anywhere on this page (Alt+I).',
							'Import MIDI',
							'upload',
							() => fileInput?.click(),
							false,
							importing
						)}
					{/if}
					<Popover.Root>
						<Popover.Trigger
							disabled={readonly || exporting || loading}
							aria-label={exporting ? 'Making the file…' : 'Download'}
							class="grid size-9 place-items-center rounded-full border-2 border-muted-foreground/40 transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
						>
							<SetIcon name="download" class="size-4" />
						</Popover.Trigger>
						<Popover.Content class="w-72">
							<p class="font-semibold">Download your song</p>
							<div class="mt-2 space-y-2">
								<button
									type="button"
									onclick={() => void exportWav()}
									class="w-full rounded-lg border-2 border-muted-foreground/30 px-3 py-2 text-left text-sm outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
								>
									<strong>Sound (.wav)</strong>
									<span class="block text-xs text-muted-foreground">
										The whole song as a sound file that plays anywhere, with your effects.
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
										your effects are not included. You can import it back here.
									</span>
								</button>
							</div>
						</Popover.Content>
					</Popover.Root>
					<input
						bind:this={fileInput}
						type="file"
						accept=".mid,.midi,audio/midi,audio/x-midi"
						class="hidden"
						onchange={importFile}
					/>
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
					<Popover.Root>
						<Popover.Trigger
							class="flex h-9 items-center gap-1.5 rounded-full border-2 border-muted-foreground/40 px-3 text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
						>
							<SetIcon name="settings" class="size-4" />
							More
						</Popover.Trigger>
						<Popover.Content class="max-h-[75vh] w-[22rem] space-y-3 overflow-y-auto">
							<div>
								<p class="font-semibold">Sound</p>
								<p class="text-xs text-muted-foreground">
									Swing makes the song bounce. The others change how everything sounds.
								</p>
								<div class="flex flex-wrap items-start gap-x-1 gap-y-1">
									{@render soundKnobs()}
								</div>
							</div>
							<div class="space-y-1.5">
								<p class="font-semibold">While it plays</p>
								<div class="flex flex-wrap gap-1.5">
									{@render textButton(
										'The timeline scrolls along with the song while it plays.',
										'Follow the song',
										() => (followOn = !followOn),
										false,
										followOn
									)}
									{@render textButton(
										'The click ticks on every beat.',
										'Click: every beat',
										() => (clickBeats = 'every'),
										false,
										clickBeats === 'every'
									)}
									{@render textButton(
										'The click ticks only on the first beat of each bar.',
										'Click: first beat',
										() => (clickBeats = 'first'),
										false,
										clickBeats === 'first'
									)}
									{@render textButton(
										'The count in is one bar of ticks.',
										'Count in: 1 bar',
										() => (countBars = 1),
										false,
										countBars === 1
									)}
									{@render textButton(
										'The count in is two bars of ticks.',
										'Count in: 2 bars',
										() => (countBars = 2),
										false,
										countBars === 2
									)}
									{@render textButton(
										'Play only the bar you are editing, over and over, while you build it.',
										'Repeat one bar',
										() => (loopClip = !loopClip),
										false,
										loopClip
									)}
								</div>
							</div>
							<div class="space-y-1.5">
								<p class="font-semibold">How it looks</p>
								<div class="flex flex-wrap items-center gap-1.5">
									{@render textButton(
										'Makes every track taller, so there is more room to see the notes in each clip.',
										'Tall tracks',
										() => (rowTall = !rowTall),
										false,
										rowTall
									)}
									{@render textButton(
										'Shows the sound knobs (swing, volume, reverb, echo, muffle, crunch) in a bar under the song, so they are always in reach.',
										'Knobs under the song',
										() => setKnobsUnder(!knobsUnder),
										false,
										knobsUnder
									)}
									{@render textButton(
										big
											? 'Goes back to the usual size of buttons.'
											: 'Makes every button bigger and hides the extra views, which is easier for younger members.',
										'Big buttons',
										() => setBig(!big),
										false,
										big
									)}
									{@render textButton(
										easy
											? 'Shows everything again: song sections, chord names, sheet music, piano roll and the list of changes.'
											: 'Hides the extra views, so only the timeline and the grid are left.',
										'Simple view',
										() => setEasy(!easy),
										false,
										easy
									)}
									<KnobTipsToggle />
								</div>
							</div>
							<div class="space-y-1.5">
								<p class="font-semibold">Help</p>
								<div class="flex flex-wrap gap-1.5">
									{@render textButton(
										'Points at each part of the screen and says what it is for.',
										'Show me around',
										() => (tour = 0),
										false,
										tour >= 0
									)}
									{@render textButton(
										'Brings in a MIDI file (.mid) from another music program.',
										'Import a .mid file',
										() => fileInput?.click(),
										importing || readonly
									)}
								</div>
								<ol class="list-decimal space-y-0.5 pl-5 text-xs text-muted-foreground">
									<li>Press Loops and pick a drum beat. It goes on a track and plays.</li>
									<li>Add a bass, some chords or a tune from the same list.</li>
									<li>Double-click a block to change its notes. Drag its top strip to move it.</li>
									<li>The space bar plays and stops. Press a bar number to start there.</li>
								</ol>
							</div>
							{#if !easy}
								<details>
									<summary class="cursor-pointer font-semibold">History</summary>
									<p class="font-semibold">History</p>
									<p class="text-xs text-muted-foreground">
										Press a step to go back (or forward) to how the song was then.
									</p>
									{#if history.entries.length > 1}
										<input
											type="range"
											min="0"
											max={history.entries.length - 1}
											step="1"
											value={history.current}
											disabled={readonly}
											aria-label="Slide back or forward through your changes"
											oninput={(event) => history.jumpTo(Number(event.currentTarget.value))}
											class="mt-1.5 w-full accent-primary"
										/>
									{/if}
									<ol class="mt-1 max-h-64 space-y-0.5 overflow-y-auto">
										{#each history.entries
											.map((entry, index) => ({ entry, index }))
											.reverse() as { entry, index } (index)}
											<li>
												<button
													type="button"
													aria-current={index === history.current ? 'step' : undefined}
													disabled={readonly}
													onclick={() => history.jumpTo(index)}
													class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary {index ===
													history.current
														? 'bg-primary/20 font-bold'
														: index > history.current
															? 'text-muted-foreground'
															: ''}"
												>
													<span class="truncate">{entry.label}</span>
													<span class="shrink-0 text-muted-foreground">{index}</span>
												</button>
											</li>
										{/each}
									</ol>
								</details>
							{/if}
						</Popover.Content>
					</Popover.Root>
				</span>
			</div>
		</Card>

		{#if knobsUnder}
			<!-- The sound knobs (the mixer), kept in reach right under the player -->
			<Card class="flex flex-wrap items-center gap-x-2 gap-y-1 p-2" data-knobsbar data-tour="knobs">
				<p
					class="flex items-center gap-1.5 px-2 text-xs font-bold tracking-wide text-muted-foreground uppercase"
				>
					<SetIcon name="settings" class="size-4 text-primary" />
					Sound
				</p>
				<div class="flex min-w-0 flex-1 flex-wrap items-start gap-x-1 gap-y-1">
					{@render soundKnobs()}
				</div>
				<button
					type="button"
					aria-label="Hide the sound knobs (they come back under View)"
					title="Hide the sound knobs (they come back under View)"
					onclick={() => setKnobsUnder(false)}
					class="ml-auto grid size-7 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/60"
				>
					<SetIcon name="x" class="size-4" />
				</button>
			</Card>
		{/if}

		{#if loadError}
			<p role="alert" class="font-semibold text-destructive">{loadError}</p>
		{/if}
		{#if importPlan}
			<!-- Choose what to bring in from a MIDI file before anything changes -->
			<Card class="space-y-3 p-3" data-importpanel>
				<div class="flex items-start gap-2">
					<div class="flex-1">
						<h3 class="font-bold">Bring in "{importPlan.name}"</h3>
						<p class="text-sm text-muted-foreground">
							Tick the tracks you want. Nothing changes until you press Bring it in.
						</p>
					</div>
					<button
						type="button"
						aria-label="Cancel the import"
						onclick={() => (importPlan = undefined)}
						class="grid size-7 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/60"
					>
						<SetIcon name="x" class="size-4" />
					</button>
				</div>
				{#each importPlan.scan.notes as note, index (index)}
					<p class="rounded border-2 border-muted-foreground/40 p-2 text-sm">{note}</p>
				{/each}
				<ul class="space-y-1">
					{#each importPlan.scan.tracks as track (track.id)}
						<li
							class="flex flex-wrap items-center gap-2 rounded border border-muted-foreground/30 p-1.5"
						>
							<label class="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
								<input
									type="checkbox"
									bind:checked={importPlan.options.use[track.id]}
									disabled={!track.drums &&
										!importPlan.options.use[track.id] &&
										(importEstimate?.tunes ?? 0) >= MAX_INSTRUMENT_LANES}
									class="size-4 accent-primary"
								/>
								<span class="truncate">{track.name || `Track ${track.id + 1}`}</span>
								<span class="font-normal text-muted-foreground">
									{track.drums ? 'drums' : 'tune'}, {track.notes}
									{track.notes === 1 ? 'note' : 'notes'}, bars {track.firstBar + 1} to {track.lastBar +
										1}{!track.drums &&
									!importPlan.options.use[track.id] &&
									(importEstimate?.tunes ?? 0) >= MAX_INSTRUMENT_LANES
										? `. Untick another tune track first: a song has room for ${MAX_INSTRUMENT_LANES}.`
										: ''}
								</span>
							</label>
							{#if !track.drums}
								<label class="flex items-center gap-1 text-xs font-semibold">
									<input
										type="checkbox"
										checked={importPlan.options.topOnly[track.id] === true}
										onchange={(event) => {
											if (importPlan)
												importPlan.options.topOnly[track.id] = event.currentTarget.checked;
										}}
										class="size-4 accent-primary"
									/>
									Top note only
								</label>
								<select
									aria-label="Sound for {track.name || `track ${track.id + 1}`}"
									bind:value={importPlan.options.instruments[track.id]}
									class="h-8 rounded border-2 border-muted-foreground/40 bg-background px-1 text-sm"
								>
									{#each INSTRUMENTS as item (item.id)}
										<option value={item.id}>{item.label}</option>
									{/each}
								</select>
							{/if}
						</li>
					{/each}
				</ul>
				{#if importEstimate}
					<p
						role="status"
						class="rounded border-2 p-2 text-sm font-semibold {importNotes > MAX_SONG_NOTES
							? 'border-destructive text-destructive'
							: 'border-primary/40'}"
					>
						{importEstimate.tunes} of {MAX_INSTRUMENT_LANES} tune tracks ticked. About {importNotes}
						of {MAX_SONG_NOTES} notes
						{#if importNotes > MAX_SONG_NOTES}
							(too many: {importNotes - MAX_SONG_NOTES} would be left out at the end of the last tracks).
							Untick a track, choose fewer bars, or try the choices below.
						{:else}
							fit.
						{/if}
						{#if importCounts && importCounts.before > importCounts.after}
							<span class="block font-normal">
								Bars that repeat are kept once: {importCounts.before} notes in the file's tracks became
								{importCounts.after}.
							</span>
						{/if}
					</p>
				{/if}
				<label class="flex items-center gap-2 text-sm font-semibold">
					<input
						type="checkbox"
						bind:checked={importPlan.options.quiet}
						class="size-4 accent-primary"
					/>
					Leave out the very quietest notes
					<span class="font-normal text-muted-foreground">
						(the soft "ghost" notes you barely hear)
					</span>
				</label>
				<div class="flex flex-wrap items-end gap-3 text-sm font-semibold">
					<label class="flex flex-col gap-0.5">
						Notes line up to
						<select
							bind:value={importPlan.options.snap}
							class="h-8 rounded border-2 border-muted-foreground/40 bg-background px-1 font-normal"
						>
							<option value={1}>Sixteenths (most exact)</option>
							<option value={2}>Eighths</option>
							<option value={4}>Quarters (simplest)</option>
						</select>
					</label>
					<label class="flex flex-col gap-0.5">
						From bar
						<input
							type="number"
							min="1"
							max={importPlan.scan.bars}
							value={importPlan.options.fromBar + 1}
							onchange={(event) => {
								if (!importPlan) return;
								const value = Math.min(
									importPlan.scan.bars,
									Math.max(1, Math.round(Number(event.currentTarget.value) || 1))
								);
								importPlan.options.fromBar = value - 1;
								if (importPlan.options.toBar < value - 1)
									importPlan.options.toBar = Math.min(importPlan.scan.bars, value + 63) - 1;
							}}
							class="h-8 w-20 rounded border-2 border-muted-foreground/40 bg-background px-1 font-normal"
						/>
					</label>
					<label class="flex flex-col gap-0.5">
						To bar
						<input
							type="number"
							min="1"
							max={importPlan.scan.bars}
							value={importPlan.options.toBar + 1}
							onchange={(event) => {
								if (!importPlan) return;
								const value = Math.min(
									importPlan.scan.bars,
									Math.max(1, Math.round(Number(event.currentTarget.value) || 1))
								);
								importPlan.options.toBar = Math.max(importPlan.options.fromBar, value - 1);
							}}
							class="h-8 w-20 rounded border-2 border-muted-foreground/40 bg-background px-1 font-normal"
						/>
					</label>
					<label class="flex flex-col gap-0.5">
						Speed (bpm)
						<input
							type="number"
							min={TEMPO_MIN}
							max={TEMPO_MAX}
							bind:value={importPlan.options.tempo}
							class="h-8 w-20 rounded border-2 border-muted-foreground/40 bg-background px-1 font-normal"
						/>
					</label>
					<button
						type="button"
						onclick={runImport}
						disabled={importing}
						class="h-9 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground outline-none focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
					>
						Bring it in
					</button>
				</div>
			</Card>
		{/if}
		{#if importError}
			<p role="alert" class="font-semibold text-destructive">{importError}</p>
		{/if}
		{#if importMessages.length > 0}
			<div role="status" class="flex items-start gap-2 rounded border-2 border-primary/40 p-2">
				<ul class="flex-1 space-y-0.5 text-sm">
					{#each importMessages as message, index (index)}
						<li>{message}</li>
					{/each}
				</ul>
				<button
					type="button"
					aria-label="Close this message"
					onclick={() => (importMessages = [])}
					class="grid size-6 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/60"
				>
					<SetIcon name="x" class="size-4" />
				</button>
			</div>
		{/if}
		{#if sound.settings.volume === 0}
			<p role="status" class="rounded border-2 border-muted-foreground/50 p-2">
				Your sound volume is 0, so you will hear nothing. You can turn it up in
				<a href={resolve('/(member)/account')} class="underline">Account, then Comfort</a>.
			</p>
		{/if}

		<!-- A song with nothing in it starts with a choice of ready-made songs -->
		{#if songNotes === 0 && !readonly}
			<Card class="space-y-2 p-3">
				<p class="flex items-center gap-2 font-bold">
					<SetIcon name="music" class="size-5 text-primary" />
					Start your song
				</p>
				<p class="text-sm text-muted-foreground">
					Press a ready-made song to fill the timeline and change anything you like (Ctrl+Z brings
					back the empty song), pick a loop from the Loops list, or bring in a MIDI file.
				</p>
				<div class="flex flex-wrap gap-2">
					{#each SONG_TEMPLATES as one (one.id)}
						<button
							type="button"
							onclick={() => applyTemplate(one.id)}
							class="rounded-xl border-2 border-muted-foreground/40 px-4 py-2 text-left outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
						>
							<strong class="flex items-center gap-1.5">
								<SetIcon name="play" class="size-4 text-primary" />
								{one.label}
							</strong>
							<span class="block max-w-56 text-xs text-muted-foreground">{one.blurb}</span>
						</button>
					{/each}
					<button
						type="button"
						onclick={() => fileInput?.click()}
						class="rounded-xl border-2 border-dashed border-primary/60 px-4 py-2 text-left outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
					>
						<strong class="flex items-center gap-1.5">
							<SetIcon name="upload" class="size-4 text-primary" />
							Import a MIDI file
						</strong>
						<span class="block max-w-56 text-xs text-muted-foreground">
							A .mid file from another music program. Press here, or drop it anywhere on the page.
						</span>
					</button>
				</div>
			</Card>
		{/if}

		<!-- The timeline: a lane for each drum kit or instrument, a bar for each bar of the song -->
		{#snippet timelinePane()}
			<div class="min-w-0 flex-1">
				<Card class="space-y-2 p-2" data-tour="timeline">
					<div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1">
						<div
							class="flex flex-wrap items-center gap-1.5"
							role="group"
							aria-label="Where to play from"
						>
							{#if region && !loopClip}
								<button
									type="button"
									onclick={clearLoop}
									class="h-8 rounded-full border-2 border-primary bg-primary/15 px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
								>
									Looping bars {region.start + 1} to {region.end + 1}. Press to play it all.
								</button>
							{:else if loopClip}
								<span class="text-xs font-semibold">Repeating the bar you are editing</span>
							{:else}
								<span class="text-xs text-muted-foreground">
									Press a bar number to start there, or drag over some to loop them
								</span>
							{/if}
						</div>
						<!-- How big the timeline is, and the extra tools -->
						<div
							class="ml-auto flex flex-wrap items-center gap-1.5"
							role="group"
							aria-label="Zoom and tools"
						>
							{@render iconButton(
								'Zoom out: smaller bars, so you can see more of the song',
								'zoom-out',
								() => zoomBy(1 / ZOOM_STEP),
								barPx <= ZOOM_MIN,
								true
							)}
							{@render iconButton(
								'Zoom in: bigger bars, so you can place clips more exactly',
								'zoom-in',
								() => zoomBy(ZOOM_STEP),
								barPx >= ZOOM_MAX,
								true
							)}
							{@render textButton(
								'Makes the bars fill the width of the page.',
								'Fit',
								() => (autoFit = true),
								false,
								autoFit
							)}
							{@render textButton(
								'Shows or hides the extra tools: the length of the song, snap, key, song sections, chord names and more.',
								showMore ? 'Fewer tools' : 'More tools',
								() => (showMore = !showMore),
								false,
								showMore
							)}
						</div>
						{#if showMore}
							<span class="h-6 w-px bg-muted-foreground/30" aria-hidden="true"></span>
							<div class="flex items-center gap-1.5" role="group" aria-label="Length of the song">
								<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
									Bars
								</span>
								<Tooltip.Root disabled={!knobTips.on}>
									<Tooltip.Trigger>
										{#snippet child({ props })}<button
												{...props}
												type="button"
												aria-label="One bar shorter"
												disabled={readonly || bars <= 1}
												onclick={() => setBars(bars - 1)}
												class="grid size-7 place-items-center rounded-full border-2 border-muted-foreground/40 outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
											>
												<SetIcon name="chevron-down" class="size-4" />
											</button>{/snippet}
									</Tooltip.Trigger><Tooltip.Content class="max-w-60">
										Makes the song one bar shorter. A bar cut off the end is lost (Ctrl+Z brings it
										back).
									</Tooltip.Content>
								</Tooltip.Root>
								<span class="w-6 text-center text-sm font-bold" aria-live="off">{bars}</span>
								<Tooltip.Root disabled={!knobTips.on}>
									<Tooltip.Trigger>
										{#snippet child({ props })}<button
												{...props}
												type="button"
												aria-label="One bar longer"
												disabled={readonly || bars >= SONG_BARS_MAX}
												onclick={() => setBars(bars + 1)}
												class="grid size-7 place-items-center rounded-full border-2 border-muted-foreground/40 outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
											>
												<SetIcon name="chevron-up" class="size-4" />
											</button>{/snippet}
									</Tooltip.Trigger><Tooltip.Content class="max-w-60">
										Makes the song one bar longer, up to 64 bars.
									</Tooltip.Content>
								</Tooltip.Root>
								<Tooltip.Root disabled={!knobTips.on}>
									<Tooltip.Trigger>
										{#snippet child({ props })}<button
												{...props}
												type="button"
												aria-label="Eight bars longer"
												disabled={readonly || bars >= SONG_BARS_MAX}
												onclick={() => setBars(bars + 8)}
												class="h-7 rounded-full border-2 border-muted-foreground/40 px-2 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
											>
												+8
											</button>{/snippet}
									</Tooltip.Trigger><Tooltip.Content class="max-w-60">
										Makes the song eight bars longer, up to 64 bars.
									</Tooltip.Content>
								</Tooltip.Root>
							</div>
							<span class="h-6 w-px bg-muted-foreground/30" aria-hidden="true"></span>
							<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Snap">
								<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
									Snap
								</span>
								{#each SNAPS as one (one.id)}
									{@render textButton(
										one.help,
										one.label,
										() => (snapId = one.id),
										false,
										snapId === one.id
									)}
								{/each}
							</div>
						{/if}
						{#if showMore}
							<span class="h-6 w-px bg-muted-foreground/30" aria-hidden="true"></span>
							<!-- Tools for the bar the cursor is on (they also work from the keyboard and on a phone) -->
							<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Bar tools">
								<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
									{laneName(cursor.lane)}, bar {cursor.bar + 1}
								</span>
								{@render iconButton(
									`Copy ${pickedCount > 1 ? 'the picked bars' : 'this bar'} (Ctrl+C)`,
									'copy',
									copyBar,
									!hasPickedNotes
								)}
								{@render iconButton(
									'Paste (Ctrl+V)',
									'clipboard-paste',
									pasteBar,
									readonly || !canPaste
								)}
								{@render iconButton(
									pickedCount > 1
										? 'Copy the picked bars into the bars just after them'
										: 'Copy this bar into the next bar',
									'copy-plus',
									copyToNext,
									readonly || !hasPickedNotes || picked.bar2 + 1 >= bars
								)}
								{@render iconButton(
									`Empty ${pickedCount > 1 ? 'the picked bars' : 'this bar'} (Delete)`,
									'x',
									emptyPicked,
									readonly || !hasPickedNotes
								)}
								{#if pickedCount > 1}
									<span class="text-xs text-muted-foreground">{pickedBars(picked)} picked</span>
								{/if}
								{#if showMore}
									{@render textButton(
										'The loop starts at this bar.',
										'Loop from here',
										loopFromHere,
										false
									)}
									{@render textButton(
										'The loop ends at this bar.',
										'Loop to here',
										loopToHere,
										false
									)}
									{@render textButton(
										'Puts an empty bar before this one in every track.',
										'Insert bar',
										() => insertBar(cursor.bar),
										readonly || bars >= SONG_BARS_MAX
									)}
									{@render textButton(
										'Takes this bar out of every track. The bars after it move back.',
										'Delete bar',
										() => deleteBar(cursor.bar),
										readonly || bars <= 1
									)}
									{@render textButton(
										'Takes every note out of this track.',
										'Empty track',
										() => emptyLane(cursor.lane),
										readonly
									)}
								{/if}
							</div>
						{/if}
						{#if !easy && showMore}
							<span class="h-6 w-px bg-muted-foreground/30" aria-hidden="true"></span>
							<!-- Key, song sections and chord names -->
							<div
								class="flex flex-wrap items-center gap-1.5"
								role="group"
								aria-label="Key, song sections and chord names"
								data-tour="parts"
							>
								<label
									class="flex items-center gap-1 text-xs font-bold tracking-wide text-muted-foreground uppercase"
								>
									Key
									<select
										value={key}
										disabled={readonly}
										onchange={(event) => (key = event.currentTarget.value as KeyName)}
										class="h-8 rounded-full border-2 border-muted-foreground/40 bg-background px-2 text-xs font-semibold text-foreground outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
									>
										{#each KEYS as name (name)}
											<option value={name}>{name} major</option>
										{/each}
									</select>
								</label>
								{@render textButton(
									'Makes a song section (like Verse or Chorus) from the picked bars. Drag its grip onto a bar to copy it there.',
									'Make a section',
									() => addSection(picked.bar1, picked.bar2),
									readonly || sections.length >= MAX_SECTIONS
								)}
								{@render textButton(
									'Gives the picked bars chords that belong to the key: one a bar, going round.',
									'Suggest chord names',
									suggestChords,
									readonly
								)}
								{#each STAMPS as way (way.id)}
									{@render textButton(
										way.help,
										way.label,
										() => (stampHow = way.id),
										false,
										stampHow === way.id
									)}
								{/each}
								{@render textButton(
									'Fills the picked tune bars with their chords, the way chosen on the left.',
									'Fill from chord names',
									() => stampPicked(stampHow),
									readonly || lane.kind !== 'instrument'
								)}
							</div>
						{/if}
					</div>

					{#if !easy}
						<SongMap
							tracks={lanes.map((item, index) => ({
								colour: laneColour(index),
								clips: item.clips.map((clip) => ({ start: clip.start, length: clip.length }))
							}))}
							{bars}
							current={cursor.bar}
							playing={playing && playingBar >= 0 ? playingBar + Math.max(0, current) / STEPS : -1}
							viewFrom={Math.max(0, scrollX / barPx)}
							viewTo={Math.min(bars, (scrollX + Math.max(0, timelineWidth - HEADER_PX)) / barPx)}
							onjump={(bar: number) => {
								select(cursor.lane, bar);
								const box = timelineElement;
								if (box)
									box.scrollLeft = Math.max(0, bar * barPx - (box.clientWidth - HEADER_PX) / 2);
							}}
						/>
					{/if}
					<ContextMenu
						label="Bar menu"
						items={timelineMenu}
						restoreFocus={() =>
							timelineElement?.querySelector<HTMLElement>(
								`[data-lane="${cursor.lane}"][data-bar="${cursor.bar}"]`
							)}
					>
						{#snippet children(menuProps)}
							<section
								{...menuProps}
								bind:this={timelineElement}
								bind:clientWidth={timelineWidth}
								onscroll={(event) => (scrollX = event.currentTarget.scrollLeft)}
								aria-label="The timeline"
								class="overflow-x-auto rounded-lg border border-muted-foreground/20"
								onpointerdowncapture={aim}
								oncontextmenucapture={(event: MouseEvent) => {
									// Bars, lane names and bar numbers have the menu; the sliders and buttons keep the
									// browser's own menu
									if (!aim(event)) {
										event.stopPropagation();
										event.preventDefault();
										const under = event.target instanceof Element ? event.target : null;
										const box = under?.closest('input, textarea');
										openOwnMenu(
											event.clientX,
											event.clientY,
											box ? 'Text menu' : 'Song menu',
											box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement
												? textEntries(box)
												: toolMenu()
										);
									}
								}}
							>
								<div class="relative w-max min-w-full">
									{#if !easy && showMore}
										<!-- The parts of the song: named blocks of bars. Drag a block onto a bar to copy it there. -->
										<div class="flex" style:height="1.75rem" data-tour="sections">
											<span
												class="sticky left-0 z-20 shrink-0 border-r border-muted-foreground/20 bg-card px-2 text-xs leading-7 font-bold tracking-wide text-muted-foreground uppercase"
												style:width="{HEADER_PX}px"
											>
												Song sections
											</span>
											<div class="relative" style:width="{bars * barPx}px">
												{#each sections as part, index (index)}
													<div
														class="absolute top-0.5 bottom-0.5 flex items-center overflow-hidden rounded-md border-2"
														style:left="{part.from * barPx}px"
														style:width="{(part.to - part.from + 1) * barPx}px"
														style:border-color={laneColour(part.colour)}
														style:background="color-mix(in oklab, {laneColour(part.colour)} 30%, transparent)"
													>
														<button
															type="button"
															aria-label="Drag {part.name} to a bar to copy it there"
															title="Drag to copy this section to another bar"
															tabindex="-1"
															disabled={readonly}
															onpointerdown={(event) => sectionDown(event, index)}
															class="h-full w-3 shrink-0 cursor-grab text-xs leading-none outline-none select-none disabled:opacity-30"
														>
															⋮
														</button>
														<Popover.Root>
															<Popover.Trigger
																aria-label="{part.name}, bars {part.from + 1} to {part.to +
																	1}. Press to change it."
																class="h-full min-w-0 flex-1 truncate px-1 text-left text-[11px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary"
															>
																{part.name}
															</Popover.Trigger>
															<Popover.Content class="w-64">
																<p class="font-semibold">
																	{part.name}: bars {part.from + 1} to {part.to + 1}
																</p>
																<label
																	class="mt-2 block text-xs font-semibold"
																	for="part-name-{index}"
																>
																	Name
																</label>
																<input
																	id="part-name-{index}"
																	type="text"
																	maxlength="20"
																	value={part.name}
																	disabled={readonly}
																	onchange={(event) =>
																		renameSection(index, event.currentTarget.value)}
																	class="mt-0.5 h-8 w-full rounded-md border-2 border-muted-foreground/40 bg-background px-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
																/>
																<div class="mt-2 flex flex-wrap items-center gap-1.5">
																	{@render textButton(
																		'Changes the colour of this section.',
																		'Colour',
																		() => recolourSection(index),
																		readonly
																	)}
																	{@render textButton(
																		'Copies this section and puts the copy right after it. The bars after it move along.',
																		'Repeat it',
																		() => repeatSectionAfter(index),
																		readonly || bars + (part.to - part.from + 1) > SONG_BARS_MAX
																	)}
																	{@render textButton(
																		'Takes away the name. The bars and their notes stay.',
																		'Remove name',
																		() => deleteSection(index),
																		readonly
																	)}
																</div>
															</Popover.Content>
														</Popover.Root>
													</div>
												{/each}
											</div>
										</div>
									{/if}
									<!-- The bar numbers. Drag over them to pick a region to loop. -->
									<div class="flex" style:height="1.5rem">
										<span
											class="sticky left-0 z-20 shrink-0 border-r border-muted-foreground/20 bg-card px-2 text-xs leading-6 font-bold tracking-wide text-muted-foreground uppercase"
											style:width="{HEADER_PX}px"
										>
											Tracks
										</span>
										{#each Array.from({ length: bars }, (_, index) => index) as bar (bar)}
											<button
												type="button"
												data-ruler={bar}
												aria-label="Bar {bar + 1}. Press to start here, or drag to loop some bars."
												tabindex="-1"
												onpointerdown={(event) => rulerDown(event, bar)}
												class="shrink-0 cursor-col-resize border-l border-muted-foreground/20 text-center text-[11px] leading-6 outline-none select-none {region &&
												bar >= region.start &&
												bar <= region.end
													? 'bg-primary/30 font-bold'
													: 'text-muted-foreground hover:bg-muted'} {playingBar === bar
													? 'bg-primary text-primary-foreground'
													: ''} {bar % 4 === 0 ? 'border-l-muted-foreground/60' : ''}"
												style:width="{barPx}px"
											>
												{bar + 1}
											</button>
										{/each}
									</div>

									{#if !easy && showMore}
										<!-- The chord of each bar -->
										<div class="flex border-t border-muted-foreground/20" data-tour="chords">
											<span
												class="sticky left-0 z-20 shrink-0 border-r border-muted-foreground/20 bg-card px-2 text-xs leading-6 font-bold tracking-wide text-muted-foreground uppercase"
												style:width="{HEADER_PX}px"
											>
												Chord names
											</span>
											{#each chords as chord, bar (bar)}
												<ChordPicker
													value={chord}
													{bar}
													songKey={key}
													{readonly}
													width={barPx}
													onpick={(text: string) => setChord(bar, text)}
												/>
											{/each}
										</div>
									{/if}
									{#each lanes as item, laneIndex (laneIndex)}
										{@const colour = laneColour(laneIndex)}
										<div class="group flex border-t border-muted-foreground/20">
											<!-- The lane's name: press the picture to edit the lane -->
											<div
												data-lanehead={laneIndex}
												class="sticky left-0 z-10 flex shrink-0 items-center gap-1 border-r border-muted-foreground/20 bg-card px-1.5 {laneIndex ===
												activeLane
													? 'shadow-[inset_4px_0_0_var(--lane)]'
													: ''} {laneDrag &&
												laneDrag.over === laneIndex &&
												canMoveLane(laneDrag.from, laneIndex)
													? 'outline-2 -outline-offset-2 outline-primary'
													: ''} {laneDrag?.from === laneIndex ? 'opacity-50' : ''}"
												style:width="{HEADER_PX}px"
												style:--lane={colour}
											>
												{#if trackLevels.length > 0}
													<!-- How loud this track is right now -->
													<span
														aria-hidden="true"
														class="pointer-events-none absolute inset-y-1 right-0.5 w-1 overflow-hidden rounded-full bg-muted/60"
													>
														<span
															class="absolute inset-x-0 bottom-0 h-full origin-bottom rounded-full"
															style:transform="scaleY({trackLevels[laneIndex] ?? 0})"
															style:background={colour}
														></span>
													</span>
												{/if}
												<button
													type="button"
													aria-label="Drag to move {laneName(
														laneIndex
													)}. The track menu has Move up and Move down."
													title="Drag to move this track"
													tabindex="-1"
													disabled={readonly}
													onpointerdown={(event) => gripDown(event, laneIndex)}
													class="grid h-9 w-3 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/60 outline-none select-none hover:text-foreground disabled:opacity-30"
												>
													<span aria-hidden="true" class="text-xs leading-none">⋮</span>
												</button>
												<Tooltip.Root disabled={!knobTips.on}>
													<Tooltip.Trigger>
														{#snippet child({ props })}
															<button
																{...props}
																type="button"
																aria-pressed={laneIndex === activeLane}
																aria-label="Edit {laneName(laneIndex)}. Press to pick {item.kind ===
																'instrument'
																	? 'another instrument'
																	: 'another drum kit'}."
																onclick={(event) => {
																	select(laneIndex, cursor.bar);
																	openInstrumentFrom(event, laneIndex);
																}}
																class="grid size-9 shrink-0 place-items-center rounded-xl border-2 outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {laneIndex ===
																activeLane
																	? 'border-primary bg-primary/20'
																	: 'border-muted-foreground/30 hover:border-primary/70'}"
																style:color="color-mix(in oklab, {colour} 55%, var(--foreground))"
															>
																{#if item.kind === 'drums'}
																	<DrumGlyph id={kitOf(item.kit).glyph} class="size-6" />
																{:else}
																	<InstrumentGlyph id={item.instrument ?? ''} class="size-6" />
																{/if}
															</button>
														{/snippet}
													</Tooltip.Trigger>
													<Tooltip.Content class="max-w-60">
														<strong>{laneName(laneIndex)}.</strong>
														{item.kind === 'drums'
															? `${kitOf(item.kit).help} Press the picture to pick another kit.`
															: `${instrumentOf(item.instrument ?? '').help} Press the picture to pick another instrument.`}
													</Tooltip.Content>
												</Tooltip.Root>
												<span class="min-w-0 flex-1">
													<span class="flex items-center gap-0.5">
														{#if renamingLane === laneIndex}
															<input
																use:focusSelect
																type="text"
																maxlength={CLIP_NAME_MAX}
																aria-label="Name of {laneName(laneIndex)}"
																value={item.name ?? ''}
																placeholder={laneName(laneIndex)}
																onblur={(event) => renameLane(laneIndex, event.currentTarget.value)}
																onkeydown={(event) => {
																	if (event.key === 'Enter') event.currentTarget.blur();
																	else if (event.key === 'Escape') renamingLane = undefined;
																	event.stopPropagation();
																}}
																class="h-5 min-w-0 flex-1 rounded border border-primary bg-background px-1 text-xs font-bold outline-none"
															/>
														{:else}
															<span class="min-w-0 flex-1 truncate text-xs font-bold">
																{laneName(laneIndex)}
															</span>
														{/if}
														<button
															type="button"
															aria-label="Menu for {laneName(laneIndex)}"
															title="Track menu: rename, change instrument or kit, move, duplicate, remove"
															onclick={openTrackMenu}
															class="grid size-5 shrink-0 place-items-center rounded text-sm leading-none font-bold text-muted-foreground outline-none hover:bg-muted-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60"
														>
															<span aria-hidden="true">⋯</span>
														</button>
													</span>
													<span class="flex items-center gap-0.5">
														<Tooltip.Root disabled={!knobTips.on}>
															<Tooltip.Trigger>
																{#snippet child({ props })}<button
																		{...props}
																		type="button"
																		aria-pressed={Boolean(muted[laneIndex])}
																		aria-label="Mute {laneName(laneIndex)}"
																		onclick={() => (muted[laneIndex] = !muted[laneIndex])}
																		class="size-5 rounded text-[10px] leading-none font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/60 {muted[
																			laneIndex
																		]
																			? 'bg-destructive text-background'
																			: 'bg-muted text-muted-foreground hover:bg-muted-foreground/30'}"
																	>
																		M
																	</button>{/snippet}
															</Tooltip.Trigger><Tooltip.Content class="max-w-60">
																Mute: silences this track while you listen. It is not saved.
															</Tooltip.Content>
														</Tooltip.Root>
														<Tooltip.Root disabled={!knobTips.on}>
															<Tooltip.Trigger>
																{#snippet child({ props })}<button
																		{...props}
																		type="button"
																		aria-pressed={Boolean(soloed[laneIndex])}
																		aria-label="Solo {laneName(laneIndex)}"
																		onclick={() => (soloed[laneIndex] = !soloed[laneIndex])}
																		class="size-5 rounded text-[10px] leading-none font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/60 {soloed[
																			laneIndex
																		]
																			? 'bg-primary text-primary-foreground'
																			: 'bg-muted text-muted-foreground hover:bg-muted-foreground/30'}"
																	>
																		S
																	</button>{/snippet}
															</Tooltip.Trigger><Tooltip.Content class="max-w-60">
																Solo: plays only this track while you listen. It is not saved.
															</Tooltip.Content>
														</Tooltip.Root>
														<input
															type="range"
															min="0"
															max="100"
															step="5"
															value={item.level}
															disabled={readonly}
															aria-label="Volume of {laneName(laneIndex)}"
															title="Volume: {item.level}%"
															oninput={(event) =>
																setLaneLevel(laneIndex, Number(event.currentTarget.value))}
															class="ml-0.5 h-1.5 w-12 min-w-0 accent-primary"
														/>
													</span>
												</span>
											</div>
											<!-- The bars of the lane, and over them its clips -->
											<div
												class="relative flex"
												style:width="{bars * barPx}px"
												data-cliplayer
												role="presentation"
												ondragover={(event) => loopHover(event, laneIndex)}
												ondragleave={() => {
													if (loopOver?.lane === laneIndex) loopOver = undefined;
												}}
												ondrop={(event) => loopDrop(event, laneIndex)}
											>
												{#each Array.from({ length: bars }, (_, index) => index) as bar (bar)}
													{@const notes = barNotes(item, bar)}
													{@const covered = item.clips.some(
														(other) =>
															other.start < (bar + 1) * STEPS && clipEnd(other) > bar * STEPS
													)}
													{@const inRegion = region && bar >= region.start && bar <= region.end}
													{@const dropping = dropState(laneIndex, bar)}
													{@const group = inPicked(laneIndex, bar) && pickedCount > 1}
													<button
														type="button"
														data-lane={laneIndex}
														data-bar={bar}
														aria-label={barDescription(laneIndex, bar)}
														title={barDescription(laneIndex, bar)}
														tabindex={cursor.lane === laneIndex && cursor.bar === bar ? 0 : -1}
														onfocus={() => {
															if (cursor.lane !== laneIndex || cursor.bar !== bar)
																select(laneIndex, bar);
														}}
														onpointerdown={(event) => barDown(event, laneIndex, bar)}
														onkeydown={(event) => barKey(event, laneIndex, bar)}
														ondblclick={() => openEditor(laneIndex, bar)}
														style:width="{barPx}px"
														style:--lane={colour}
														class="relative {rowTall
															? 'h-28'
															: 'h-20'} shrink-0 border-l border-muted-foreground/20 outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary {bar %
															4 ===
														0
															? 'border-l-muted-foreground/60'
															: ''} {inRegion ? 'bg-primary/10' : ''} {playingBar === bar
															? 'bg-primary/20'
															: ''} {group ? 'bg-primary/20' : ''} {dropping === 'ok'
															? 'bg-primary/40'
															: dropping === 'no'
																? 'bg-destructive/30'
																: ''} {isDragged(laneIndex, bar)
															? 'opacity-40'
															: ''} {cursor.lane === laneIndex && cursor.bar === bar
															? 'shadow-[inset_0_0_0_2px_var(--primary)]'
															: ''}"
													>
														{#if notes.length > 0}
															<span
																class="absolute inset-0.5 overflow-hidden rounded-md"
																aria-hidden="true"
															>
																<svg
																	viewBox="0 0 16 10"
																	preserveAspectRatio="none"
																	class="absolute inset-x-0.5 top-5 bottom-2 h-[calc(100%-1.75rem)] w-[calc(100%-0.25rem)]"
																>
																	<path d={previews[laneIndex]?.[bar] ?? ''} fill={colour} />
																</svg>
																<span
																	class="absolute right-1 bottom-0 text-[10px] leading-3 font-bold"
																	style:color="color-mix(in oklab, {colour} 40%, var(--foreground))"
																>
																	{octaveLabel(item, notes)}
																</span>
															</span>
														{:else if !covered}
															<span
																class="absolute inset-0.5 rounded-md border border-dashed border-muted-foreground/25"
																aria-hidden="true"
															></span>
														{/if}
													</button>
												{/each}
												<!-- The clips: a block for each, with its top edge to move it and its right edge to stretch it -->
												{#each item.clips as clip (clip)}
													{@const sizing =
														clipDrag?.moved && clipDrag.mode === 'size' && clipDrag.clip === clip}
													{@const lifted =
														clipDrag?.moved && clipDrag.mode === 'move' && clipDrag.clip === clip}
													{@const shownLength = sizing ? clipDrag!.toLength : clip.length}
													{@const notesWide = Math.min(shownLength, clip.bars * STEPS)}
													<div
														class="pointer-events-none absolute inset-y-0.5 z-[2] rounded-md {lifted &&
														!clipDrag?.copy
															? 'opacity-40'
															: ''}"
														style:left="{clip.start * stepPx}px"
														style:width="{shownLength * stepPx}px"
														style:background="color-mix(in oklab, {colour}
														{clip === clipHere && laneIndex === activeLane ? 48 : 34}%, transparent)"
														style:box-shadow="inset 0 0 0 {clip === clipHere &&
														laneIndex === activeLane
															? 2.5
															: 1.5}px color-mix(in oklab, {colour} 75%, transparent)"
													>
														{#if !clip.loop && shownLength > notesWide}
															<span
																class="absolute inset-y-0 right-0 rounded-r-md bg-[repeating-linear-gradient(135deg,transparent_0_4px,color-mix(in_oklab,var(--muted-foreground)_25%,transparent)_4px_5px)]"
																style:left="{notesWide * stepPx}px"
																aria-hidden="true"
															></span>
														{/if}
														<button
															type="button"
															tabindex="-1"
															aria-label="{clip.name ??
																laneName(
																	laneIndex
																)}, clip. Drag to move it, hold Alt to copy it. Double-click to edit it."
															title="Drag to move this clip (hold Alt to copy it). Double-click to edit it."
															onpointerdown={(event) => clipDown(event, laneIndex, clip, 'move')}
															ondblclick={() =>
																openEditor(laneIndex, Math.floor(clip.start / STEPS))}
															class="pointer-events-auto absolute inset-x-0 top-0 flex h-5 cursor-grab touch-none items-center gap-1 rounded-t-md bg-[color-mix(in_oklab,var(--lane)_68%,transparent)] px-1.5 text-left text-[11px] leading-5 font-semibold outline-none select-none active:cursor-grabbing"
															style:--lane={colour}
														>
															<span class="min-w-0 truncate">
																{clip.name ?? laneName(laneIndex)}
															</span>
															{#if clip.loop}<span aria-hidden="true" class="shrink-0">↻</span>{/if}
														</button>
														<button
															type="button"
															tabindex="-1"
															aria-label="Stretch this clip. Drag to make it longer or shorter."
															title="Drag to make this clip longer or shorter."
															onpointerdown={(event) => clipDown(event, laneIndex, clip, 'size')}
															class="pointer-events-auto absolute inset-y-5 right-0 w-2 cursor-ew-resize touch-none rounded-r-md bg-[color-mix(in_oklab,var(--lane)_55%,transparent)] outline-none"
															style:--lane={colour}
														></button>
													</div>
												{/each}
												{#if loopOver?.lane === laneIndex}
													<div
														aria-hidden="true"
														class="pointer-events-none absolute inset-y-0.5 z-[3] rounded-md border-2 border-dashed border-primary bg-primary/20"
														style:left="{loopOver.bar * barPx}px"
														style:width="{(bars - loopOver.bar) * barPx}px"
													></div>
												{/if}
												{#if clipDrag?.moved && clipDrag.mode === 'move' && clipDrag.toLane === laneIndex}
													<div
														aria-hidden="true"
														class="pointer-events-none absolute inset-y-0.5 z-[3] rounded-md border-2 border-dashed border-primary bg-primary/20"
														style:left="{clipDrag.toStart * stepPx}px"
														style:width="{clipDrag.length * stepPx}px"
													></div>
												{/if}
											</div>
										</div>
									{/each}
									{#if playX === undefined && startAt > 0}
										<div
											aria-hidden="true"
											class="pointer-events-none absolute top-0 bottom-0 left-0 z-[5] w-0.5 bg-primary/50"
											style:transform="translateX({HEADER_PX + startAt * barPx}px)"
										></div>
									{/if}
									{#if playX !== undefined}
										<div
											aria-hidden="true"
											class="pointer-events-none absolute top-0 bottom-0 left-0 z-[5] w-0.5 bg-primary shadow-[0_0_8px_var(--primary)]"
											style:transform="translateX({playX}px)"
											style:transition={playJump ? 'none' : `transform ${60 / tempo / 4}s linear`}
										></div>
									{/if}
									{#if (instrumentLanes < MAX_INSTRUMENT_LANES || drumLanes < MAX_DRUM_LANES) && !readonly}
										<div class="sticky left-0 border-t border-muted-foreground/20 p-1.5">
											<button
												type="button"
												onclick={openAddTrackMenu}
												class="h-8 rounded-full border-2 border-dashed border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
											>
												+ Add a track
											</button>
										</div>
									{/if}
								</div>
							</section>
						{/snippet}
					</ContextMenu>
				</Card>
			</div>
		{/snippet}
		{#snippet loopsPane(resizable: boolean)}
			<!-- The loop browser: ready-made pieces to press or drag onto a track -->
			<Card
				class="space-y-2 p-3 {resizable
					? 'h-full w-full overflow-y-auto'
					: 'w-full shrink-0 lg:sticky lg:top-2 lg:w-64'}"
				data-tour="loops"
			>
				<div class="flex items-center justify-between">
					<p class="font-bold">Loops</p>
					<button
						type="button"
						aria-label="Close the loops"
						onclick={() => (showLoops = false)}
						class="grid size-7 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/60"
					>
						<SetIcon name="x" class="size-4" />
					</button>
				</div>
				<p class="text-xs text-muted-foreground">
					Ready-made pieces that fit together. Press one to add it from bar {barNumber + 1}, or drag
					it onto a track.
				</p>
				<div class="grid grid-cols-4 gap-1 lg:grid-cols-2" role="group" aria-label="Kinds of loop">
					{#each LOOP_CATEGORIES as kind (kind.id)}
						<button
							type="button"
							title={kind.help}
							aria-pressed={loopCategory === kind.id}
							onclick={() => {
								loopCategory = kind.id;
								loopNotice = '';
							}}
							class="h-8 rounded-full border-2 px-2 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {loopCategory ===
							kind.id
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-muted-foreground/40 hover:border-primary'}"
						>
							{kind.label}
						</button>
					{/each}
				</div>
				<ul class="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
					{#each shownLoops as loop (loop.id)}
						<li>
							<button
								type="button"
								draggable="true"
								title="Press to add it, or drag it onto a track"
								ondragstart={(event) => {
									draggedLoop = loop;
									if (event.dataTransfer) {
										event.dataTransfer.setData('text/plain', loop.name);
										event.dataTransfer.effectAllowed = 'copy';
									}
								}}
								ondragend={() => {
									draggedLoop = undefined;
									loopOver = undefined;
								}}
								onclick={() => addLoop(loop)}
								class="flex w-full cursor-grab items-center gap-2 rounded-xl border-2 border-muted-foreground/30 px-2 py-1.5 text-left outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 active:cursor-grabbing"
							>
								<span class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
									{#if loop.category === 'drums'}
										<DrumGlyph id="kick" class="size-6" />
									{:else}
										<InstrumentGlyph id={loop.instrument ?? ''} class="size-6" />
									{/if}
								</span>
								<span class="min-w-0 flex-1">
									<strong class="block truncate text-sm">{loop.name}</strong>
									<span class="block truncate text-xs text-muted-foreground">{loop.hint}</span>
								</span>
								<SetIcon name="plus" class="size-4 shrink-0 text-muted-foreground" />
							</button>
						</li>
					{/each}
				</ul>
				<p role="status" class="min-h-4 text-xs font-semibold text-destructive">{loopNotice}</p>
			</Card>
		{/snippet}
		{#if wideScreen && showLoops && !readonly}
			<!-- Wide screens: the Loops list can be made wider or narrower by dragging the bar between -->
			<PaneGroup direction="horizontal" autoSaveId="song-forge-loops" class="gap-0">
				<Pane defaultSize={78} minSize={50}>{@render timelinePane()}</Pane>
				<PaneResizer
					class="group mx-1 flex w-3 shrink-0 cursor-col-resize items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
					aria-label="Drag to make the loops list wider or narrower"
				>
					<span
						class="h-12 w-1 rounded-full bg-muted-foreground/40 transition-colors group-hover:bg-primary group-data-[active]:bg-primary"
					></span>
				</PaneResizer>
				<Pane defaultSize={22} minSize={16} maxSize={45}>{@render loopsPane(true)}</Pane>
			</PaneGroup>
		{:else}
			<div class="flex flex-col gap-3 lg:flex-row lg:items-start">
				{@render timelinePane()}
				{#if showLoops && !readonly}{@render loopsPane(false)}{/if}
			</div>
		{/if}
		<!-- The clip being edited: a panel under the timeline that opens for a clip -->
		{#if !editing}
			<div
				class="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-muted-foreground/30 p-3"
			>
				<span class="text-sm text-muted-foreground">
					Double-click a clip, or an empty bar, to make its notes.
				</span>
				<button
					type="button"
					onclick={() => void openEditor(cursor.lane, cursor.bar)}
					class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
				>
					Edit {laneName(cursor.lane)}, bar {cursor.bar + 1}
				</button>
			</div>
		{:else}
			<div
				data-editor
				class="space-y-3 rounded-2xl border-2 border-t-4 border-primary/40 bg-background p-2 shadow-xl lg:sticky lg:bottom-2 lg:z-20 lg:max-h-[60vh] lg:overflow-y-auto"
				style:border-top-color={laneColour(activeLane)}
			>
				<div class="flex items-center justify-between px-1">
					<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
						Editor · {laneName(activeLane)}
					</span>
					<button
						type="button"
						onclick={() => (editing = false)}
						class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
					>
						Close the editor
					</button>
				</div>
				<Card class="space-y-2 p-3">
					<div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
						<span class="flex items-center gap-2">
							<span
								class="grid size-9 place-items-center rounded-xl border-2 border-primary/60 bg-primary/10"
								style:color="color-mix(in oklab, {laneColour(activeLane)} 55%, var(--foreground))"
							>
								{#if lane.kind === 'drums'}
									<DrumGlyph id={activeLane === 0 ? 'kick' : 'conga'} class="size-6" />
								{:else}
									<InstrumentGlyph id={lane.instrument ?? ''} class="size-6" />
								{/if}
							</span>
							<span class="font-bold">
								{barName(activeLane, barNumber)}
							</span>
							{#if clipHere}
								<span class="text-xs text-muted-foreground">
									Clip from bar {Math.floor(clipHere.start / STEPS) + 1} to bar {Math.ceil(
										clipEnd(clipHere) / STEPS
									)}, notes for {clipHere.bars}
									{clipHere.bars === 1 ? 'bar' : 'bars'}{clipHere.loop ? ', looping' : ''}
								</span>
							{:else}
								<span class="text-xs text-muted-foreground">
									No clip here yet: the first note makes one
								</span>
							{/if}
						</span>
						<div
							class="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 px-2 py-1"
							role="group"
							aria-label="This bar"
						>
							<span
								class="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase"
								aria-hidden="true"
							>
								Bar
							</span>
							{@render iconButton(
								'The bar before',
								'arrow-left',
								() => select(activeLane, barNumber - 1),
								barNumber <= 0
							)}
							{@render iconButton(
								'The bar after',
								'arrow-right',
								() => select(activeLane, barNumber + 1),
								barNumber + 1 >= bars
							)}
							{@render iconButton('Copy this bar (Ctrl+C)', 'copy', copyBar, barView.length === 0)}
							{@render iconButton(
								'Paste into this bar (Ctrl+V)',
								'clipboard-paste',
								pasteBar,
								readonly || !canPaste
							)}
							{@render iconButton(
								'Copy this bar into the next bar',
								'copy-plus',
								copyToNext,
								readonly || barView.length === 0 || barNumber + 1 >= bars
							)}
							{@render iconButton(
								'Empty this bar (Delete)',
								'x',
								() => emptyBar(activeLane, barNumber),
								readonly || barView.length === 0
							)}
						</div>
						<div
							class="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 px-2 py-1"
							role="group"
							aria-label="This clip"
						>
							<span
								class="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase"
								aria-hidden="true"
							>
								Clip
							</span>
							{@render textButton(
								'Make this clip one bar longer. It plays silent past its notes unless Loop is on.',
								'Longer',
								() => resizeClip(1),
								readonly || !clipHere || roomAfterClip < STEPS
							)}
							{@render textButton(
								'Make this clip one bar shorter.',
								'Shorter',
								() => resizeClip(-1),
								readonly || !clipHere || clipHere.length <= STEPS
							)}
							{@render textButton(
								'Loop: the notes of this clip play again and again until the clip ends.',
								'Loop',
								toggleLoop,
								readonly || !clipHere,
								clipHere?.loop === true
							)}
							{@render textButton(
								'Cuts this clip in two: at the playing step while the song plays, otherwise at the start of the bar you are on.',
								'Split',
								splitHere,
								readonly || splitAt === undefined
							)}
							{#if clipHere}
								<label
									class="flex items-center gap-1 text-xs font-bold tracking-wide text-muted-foreground uppercase"
								>
									Name
									<input
										type="text"
										maxlength={CLIP_NAME_MAX}
										value={clipHere.name ?? ''}
										placeholder={laneName(activeLane)}
										disabled={readonly}
										onchange={(event) => renameClip(event.currentTarget.value)}
										class="h-8 w-32 rounded-full border-2 border-muted-foreground/40 bg-background px-3 text-xs font-semibold tracking-normal text-foreground normal-case outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
									/>
								</label>
							{/if}
							{#if showMore}
								{@render textButton(
									'Puts a copy of this clip straight after it.',
									'Duplicate',
									duplicateClip,
									readonly || !clipHere
								)}
								{@render textButton(
									'Moves this clip earlier by one snap step.',
									'Earlier',
									() => nudgeClip(-1),
									readonly || !clipHere || clipHere.start <= 0
								)}
								{@render textButton(
									'Moves this clip later by one snap step.',
									'Later',
									() => nudgeClip(1),
									readonly || !clipHere
								)}
								{@render textButton(
									'Gives the notes of this clip one more bar to go in.',
									'Notes +1 bar',
									() => changeNoteBars(1),
									readonly || !clipHere || clipHere.bars >= MAX_CLIP_BARS
								)}
								{@render textButton(
									'Takes the last bar off the notes of this clip. The notes in it are lost.',
									'Notes −1 bar',
									() => changeNoteBars(-1),
									readonly || !clipHere || clipHere.bars <= 1
								)}
								{@render textButton(
									'Takes this clip off the timeline.',
									'Delete clip',
									removeClip,
									readonly || !clipHere
								)}
							{/if}
						</div>
						{#if lane.kind === 'instrument'}
							<!-- How long a new note lasts -->
							<div
								class="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 px-2 py-1"
								role="group"
								aria-label="Length of new notes"
							>
								<span
									class="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase"
								>
									New note length
								</span>
								{#each LENGTHS as length (length)}
									<Tooltip.Root disabled={!knobTips.on}>
										<Tooltip.Trigger>
											{#snippet child({ props })}<button
													{...props}
													type="button"
													aria-pressed={noteLength === length}
													onclick={() => (noteLength = length)}
													class="h-7 min-w-7 rounded-full border-2 px-2 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {noteLength ===
													length
														? 'border-primary bg-primary text-primary-foreground'
														: 'border-muted-foreground/40 hover:border-primary'}"
												>
													{length}
												</button>{/snippet}
										</Tooltip.Trigger><Tooltip.Content class="max-w-60">
											New notes last {length}
											{length === 1 ? 'step' : 'steps'}. A step is a sixteenth of a beat.
										</Tooltip.Content>
									</Tooltip.Root>
								{/each}
							</div>
						{/if}
						<span class="ml-auto text-xs text-muted-foreground">
							{barView.length} of {MAX_BAR_NOTES} notes in this bar
						</span>
					</div>

					<!-- Changes to the whole bar (the timeline's right-click menu has the same ones) -->
					<div
						class="flex flex-wrap items-center gap-1.5 border-t border-muted-foreground/20 pt-2"
						role="group"
						aria-label="Change this bar"
					>
						<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
							Change this bar
						</span>
						{#each CHANGES as item (item.change)}
							{#if !item.tune || lane.kind === 'instrument'}
								{@render textButton(
									item.help,
									item.short,
									() => changeBar(activeLane, barNumber, item.change),
									readonly || barView.length === 0
								)}
							{/if}
						{/each}
						{#if notice}
							<span role="status" class="text-xs font-semibold text-destructive">{notice}</span>
						{/if}
					</div>

					{#if lane.kind === 'instrument'}
						<!-- The instrument of the lane being edited, the scale of the rows and their octave -->
						<div
							class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-muted-foreground/20 pt-2"
						>
							<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Instrument">
								{#each INSTRUMENTS as item (item.id)}
									<Tooltip.Root disabled={!knobTips.on}>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<button
													{...props}
													type="button"
													aria-pressed={lane.instrument === item.id}
													aria-label={item.label}
													disabled={readonly}
													onclick={() => setInstrument(item.id)}
													class="grid size-9 place-items-center rounded-full border-2 outline-none focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-60 {lane.instrument ===
													item.id
														? 'border-primary bg-primary/20'
														: 'border-muted-foreground/30 hover:border-primary/70'}"
												>
													<InstrumentGlyph id={item.id} class="size-5" />
												</button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content class="max-w-60">
											<strong>{item.label}.</strong>
											{item.help}
										</Tooltip.Content>
									</Tooltip.Root>
								{/each}
							</div>
							<div class="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1.5">
								<div class="flex items-center gap-1.5" role="group" aria-label="Octave">
									<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
										Octave
									</span>
									<Tooltip.Root disabled={!knobTips.on}>
										<Tooltip.Trigger>
											{#snippet child({ props })}<button
													{...props}
													type="button"
													aria-label="Lower notes"
													disabled={octaveShift <= -2}
													onclick={() => (octaveShift -= 1)}
													class="grid size-7 place-items-center rounded-full border-2 border-muted-foreground/40 outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
												>
													<SetIcon name="chevron-down" class="size-4" />
												</button>{/snippet}
										</Tooltip.Trigger><Tooltip.Content class="max-w-60">
											Shows lower notes, one octave down.
										</Tooltip.Content>
									</Tooltip.Root>
									<span class="min-w-6 text-center text-sm font-bold">
										{octaveShift > 0 ? `+${octaveShift}` : octaveShift}
									</span>
									<Tooltip.Root disabled={!knobTips.on}>
										<Tooltip.Trigger>
											{#snippet child({ props })}<button
													{...props}
													type="button"
													aria-label="Higher notes"
													disabled={octaveShift >= 2}
													onclick={() => (octaveShift += 1)}
													class="grid size-7 place-items-center rounded-full border-2 border-muted-foreground/40 outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
												>
													<SetIcon name="chevron-up" class="size-4" />
												</button>{/snippet}
										</Tooltip.Trigger><Tooltip.Content class="max-w-60">
											Shows higher notes, one octave up.
										</Tooltip.Content>
									</Tooltip.Root>
									<span class="text-xs text-muted-foreground">Showing {gridRange}</span>
								</div>
								<div class="flex items-center gap-1.5" role="group" aria-label="Scale">
									<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
										Scale
									</span>
									{#each SCALES as item (item.id)}
										<Tooltip.Root disabled={!knobTips.on}>
											<Tooltip.Trigger>
												{#snippet child({ props })}<button
														{...props}
														type="button"
														aria-pressed={scale === item.id}
														onclick={() => (scale = item.id)}
														class="h-7 rounded-full border-2 px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {scale ===
														item.id
															? 'border-primary bg-primary text-primary-foreground'
															: 'border-muted-foreground/40 hover:border-primary'}"
													>
														{item.label}
													</button>{/snippet}
											</Tooltip.Trigger><Tooltip.Content class="max-w-60">
												Shows the notes of the {item.label} scale. Notes you already have in other scales
												stay where they are.
											</Tooltip.Content>
										</Tooltip.Root>
									{/each}
								</div>
								{#if instrumentLanes > 1 && !readonly}
									<Tooltip.Root disabled={!knobTips.on}>
										<Tooltip.Trigger>
											{#snippet child({ props })}<button
													{...props}
													type="button"
													onclick={() => removeLane(activeLane)}
													class="h-7 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-destructive focus-visible:ring-4 focus-visible:ring-primary/50"
												>
													Remove this track
												</button>{/snippet}
										</Tooltip.Trigger><Tooltip.Content class="max-w-60">
											Removes this track and all its notes (Ctrl+Z brings it back).
										</Tooltip.Content>
									</Tooltip.Root>
								{/if}
							</div>
						</div>
					{/if}
				</Card>

				<!-- The grid. The arrow keys move between the squares and Space or Enter switches one. -->
				<Card class="overflow-x-auto p-2" data-tour="grid">
					<section aria-label="The bar">
						{#if lane.kind === 'instrument' && !easy}
							<div
								class="mb-1.5 flex flex-wrap items-center gap-1.5"
								role="group"
								aria-label="Way to edit"
							>
								<span class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
									View
								</span>
								{@render textButton(
									'Squares: one square for each step. Easy to start with.',
									'Step grid',
									() => (editView = 'grid'),
									false,
									editView === 'grid'
								)}
								{@render textButton(
									'Piano roll: notes are blocks you can move and stretch, with a bar for how loud each is.',
									'Piano roll',
									() => (editView = 'roll'),
									false,
									editView === 'roll'
								)}
							</div>
						{/if}
						{#if showRoll}
							<PianoRoll
								value={editNotes}
								steps={editSteps}
								onchange={(notes: SongNote[]) => void setEditNotes(notes)}
								low={rollRange.low}
								high={rollRange.high}
								scalePitches={rows.map((row) => row.pitch)}
								{readonly}
								{here}
								{defaultVelocity}
								colour={laneColour(activeLane)}
								canAdd={rollRoom}
								onhear={(pitch: number) =>
									void preview({ pitch, label: noteName(pitch), colour: laneColour(activeLane) })}
							/>
						{:else}
							<ContextMenu label="Square menu" items={padMenu}>
								{#snippet children(gridProps)}
									<div
										{...gridProps}
										bind:this={gridElement}
										class="min-w-[44rem] space-y-1"
										style:min-width={editSteps > STEPS ? `${7 + editSteps * 1.9}rem` : undefined}
										onkeydown={arrow}
										onpointerdowncapture={aimPad}
										oncontextmenucapture={(event) => {
											// Only the squares have the menu; the names on the left keep the browser's own
											if (!aimPad(event)) event.stopPropagation();
										}}
										role="group"
										aria-label="Steps"
									>
										<!-- The step counter: a dot for each step, and a bigger one for each beat -->
										<div class="flex h-3 items-center gap-1" aria-hidden="true">
											<span class="w-44 shrink-0"></span>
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
										{#each rows as row, rowIndex (row.pitch)}
											<div class="flex items-center gap-1">
												<span class="flex w-44 shrink-0 items-center gap-1">
													{#if row.drum}
														<Tooltip.Root disabled={!knobTips.on}>
															<Tooltip.Trigger>
																{#snippet child({ props })}
																	<span
																		{...props}
																		class="grid size-7 shrink-0 place-items-center"
																		style:color="color-mix(in oklab, {row.colour} 55%, var(--foreground))"
																	>
																		<DrumGlyph id={row.drum ?? ''} class="size-6" />
																	</span>
																{/snippet}
															</Tooltip.Trigger>
															<Tooltip.Content class="max-w-60">
																<strong>{row.label}.</strong>
																{row.help}
															</Tooltip.Content>
														</Tooltip.Root>
														<span
															class="min-w-0 flex-1 truncate text-xs font-semibold"
															title={row.label}
														>
															{row.label}
														</span>
														<button
															type="button"
															aria-pressed={Boolean(drumMuted[`${activeLane}:${row.drum}`])}
															aria-label="Silence {row.label} while listening"
															title="Silences this drum while you listen. It is not saved."
															onclick={() =>
																(drumMuted[`${activeLane}:${row.drum}`] =
																	!drumMuted[`${activeLane}:${row.drum}`])}
															class="size-5 shrink-0 rounded text-[10px] leading-none font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary/60 {drumMuted[
																`${activeLane}:${row.drum}`
															]
																? 'bg-destructive text-background'
																: 'bg-muted text-muted-foreground hover:bg-muted-foreground/30'}"
														>
															M
														</button>
														<button
															type="button"
															aria-label="Menu for {row.label}: volume and rhythms"
															title="Volume and rhythms for this drum"
															onclick={(event) => openDrumMenu(event, row)}
															class="grid size-5 shrink-0 place-items-center rounded text-sm leading-none font-bold text-muted-foreground outline-none hover:bg-muted-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60"
														>
															<span aria-hidden="true">⋯</span>
														</button>
													{:else}
														<span
															class="w-10 shrink-0 text-center text-xs font-bold"
															style:color="color-mix(in oklab, {row.colour} 60%, var(--foreground))"
														>
															{row.label}
														</span>
													{/if}
												</span>
												{#each columns as column (column)}
													{@render cell(row, rowIndex, column)}
												{/each}
											</div>
										{/each}
										{#if hiddenDrums > 0 || (lane.kind === 'drums' && showAllDrums)}
											<button
												type="button"
												onclick={() => (showAllDrums = !showAllDrums)}
												class="rounded-full px-3 py-0.5 text-xs font-semibold text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary/60"
											>
												{showAllDrums ? 'Hide the unused drums' : `Show ${hiddenDrums} more drums`}
											</button>
										{/if}
									</div>
								{/snippet}
							</ContextMenu>
						{/if}
					</section>
				</Card>
			</div>
		{/if}

		{#if !easy}
			<!-- Sheet music: for reading the notes another way (nothing can be changed here) -->
			<Card class="space-y-2 p-3" data-tour="sheet">
				<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sheet music">
					<span class="mr-1 font-bold">Sheet music</span>
					{@render textButton(
						'Hides the sheet music.',
						'Off',
						() => {
							sheet = 'off';
							sheetWrite = false;
						},
						false,
						sheet === 'off'
					)}
					{@render textButton(
						'Shows the clip being edited as sheet music.',
						'This clip',
						() => {
							sheet = 'clip';
							sheetWrite = false;
						},
						false,
						sheet === 'clip' && !sheetWrite
					)}
					{@render textButton(
						'Shows every track of the song as sheet music, bar by bar.',
						'Whole song',
						() => {
							sheet = 'song';
							sheetWrite = false;
						},
						false,
						sheet === 'song'
					)}
					{#if !readonly}
						{@render textButton(
							'Write notes by pressing the staff, on the track you are editing.',
							'Write notes',
							() => {
								sheet = 'clip';
								sheetWrite = true;
							},
							false,
							sheetWrite
						)}
					{/if}
				</div>
				{#if sheetWrite && sheet === 'clip'}
					<!-- What a press on the staff writes -->
					<div class="space-y-1.5 rounded-lg border-2 border-primary/40 p-2" data-sheetwrite>
						<p class="text-sm">
							Choose a note, then press the staff where it goes. Press the same place again to take
							it away. You are writing on <strong>{laneName(activeLane)}</strong>.
						</p>
						<div
							class="flex flex-wrap items-center gap-1.5"
							role="group"
							aria-label="What to write"
						>
							<span class="mr-1 text-xs font-bold">Write</span>
							{@render textButton(
								'Each press on the staff writes a note.',
								'Note',
								() => (sheetRest = false),
								false,
								!sheetRest
							)}
							{@render textButton(
								'Each press writes a rest: the notes in that stretch are taken away, and a note running into it is cut short.',
								'Rest',
								() => (sheetRest = true),
								false,
								sheetRest
							)}
						</div>
						{#if lane.kind !== 'drums' || sheetRest}
							<div
								class="flex flex-wrap items-center gap-1.5"
								role="group"
								aria-label="Note length"
							>
								<span class="mr-1 text-xs font-bold">Length</span>
								{#each NOTE_VALUES as value (value.id)}
									{@render textButton(
										`A ${value.label.toLowerCase()} note lasts ${value.steps} ${value.steps === 1 ? 'step' : 'steps'}.`,
										value.label,
										() => (noteValue = value.id),
										false,
										noteValue === value.id
									)}
								{/each}
								{@render textButton(
									'A dot makes the note half as long again.',
									'Dotted',
									() => (dotted = !dotted),
									false,
									dotted
								)}
							</div>
						{/if}
						{#if lane.kind !== 'drums' && !sheetRest}
							<div
								class="flex flex-wrap items-center gap-1.5"
								role="group"
								aria-label="Sharp or flat"
							>
								<span class="mr-1 text-xs font-bold">Sharp or flat</span>
								{@render textButton(
									'The staff and the key decide.',
									'Auto',
									() => (accidental = 'auto'),
									false,
									accidental === 'auto'
								)}
								{@render textButton(
									'Writes the note a half step higher.',
									'♯ Sharp',
									() => (accidental = 'sharp'),
									false,
									accidental === 'sharp'
								)}
								{@render textButton(
									'Writes the note a half step lower.',
									'♭ Flat',
									() => (accidental = 'flat'),
									false,
									accidental === 'flat'
								)}
								{@render textButton(
									'Writes the plain note, even if the key would sharpen or flatten it.',
									'♮ Natural',
									() => (accidental = 'natural'),
									false,
									accidental === 'natural'
								)}
							</div>
						{:else if lane.kind === 'drums' && !sheetRest}
							<p class="text-xs text-muted-foreground">
								On a drums track each press is one hit. The drum is the one written at that place.
							</p>
						{/if}
						<p role="status" class="min-h-5 text-sm font-semibold">{sheetNote}</p>
					</div>
				{/if}
				{#if sheet !== 'off'}
					{#if sheetStaves.length === 0}
						<p class="text-sm text-muted-foreground">
							There are no notes to show yet. Press Write notes to write some.
						</p>
					{:else}
						<SheetMusic
							staves={sheetStaves}
							description={sheetDescription}
							options={sheetOptions}
							playing={sheetPlaying}
							{tempo}
							onpick={sheet === 'song'
								? (lane: number, bar: number) => select(lane, bar)
								: undefined}
							onwrite={sheetWrite && sheet === 'clip' ? writeOnSheet : undefined}
							snap={Math.min(4, NOTE_VALUES.find((value) => value.id === noteValue)?.steps ?? 4)}
						/>
						<p class="text-xs text-muted-foreground">
							Notes are shown one after another, so a note that is still sounding when the next one
							starts is drawn cut off there. A note that goes over a bar line is tied. Drums sit on
							the lines by their own rules: low drums low, cymbals and shakers high with an x.
						</p>
					{/if}
				{/if}
			</Card>
		{/if}

		<p class="text-sm text-muted-foreground">Instrument sounds: {INSTRUMENT_CREDIT}.</p>
	</div>
</Tooltip.Provider>

<style>
	/* Big buttons: every button is taller and its words bigger, for younger members */
	.forge-big :global(button:not(.pad, [data-ruler], [data-bar], [data-cliplayer] button)) {
		min-height: 2.75rem;
		font-size: 1rem;
	}
	/* A switched-on pad is filled with its colour and glows; the tail of a long note is paler. A pad
	   that is playing right now swells. */
	.pad-on {
		background: var(--pad);
		box-shadow: 0 0 14px color-mix(in oklab, var(--pad) 60%, transparent);
	}
	.pad-tail {
		background: color-mix(in oklab, var(--pad) 45%, transparent);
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
