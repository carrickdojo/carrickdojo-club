<script lang="ts">
	// The pixel art tool: a drawing canvas, tools, a palette, a small real-size preview, and a button
	// to download the picture as a PNG. The owner can draw and save. Anyone else who can see the
	// project gets the same screen, read only (they can zoom and download).
	//
	// The picture is a list of numbers, one for each pixel (see `src/lib/pixel.ts`). The canvas is
	// only a picture of that list, so drawing means changing the list and then redrawing.
	import { beforeNavigate } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import LockIcon from '@lucide/svelte/icons/lock';
	import LockOpenIcon from '@lucide/svelte/icons/lock-open';
	import MergeIcon from '@lucide/svelte/icons/merge';
	import BlendIcon from '@lucide/svelte/icons/blend';
	import MinimizeIcon from '@lucide/svelte/icons/minimize-2';
	import ScalingIcon from '@lucide/svelte/icons/scaling';
	import SprayCanIcon from '@lucide/svelte/icons/spray-can';
	import TypeIcon from '@lucide/svelte/icons/type';
	import CopyPlusIcon from '@lucide/svelte/icons/copy-plus';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import BoxSelectIcon from '@lucide/svelte/icons/box-select';
	import CircleHelpIcon from '@lucide/svelte/icons/circle-help';
	import ClipboardPasteIcon from '@lucide/svelte/icons/clipboard-paste';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import EraserIcon from '@lucide/svelte/icons/eraser';
	import ExpandIcon from '@lucide/svelte/icons/expand';
	import FlipHorizontalIcon from '@lucide/svelte/icons/flip-horizontal-2';
	import FlipVerticalIcon from '@lucide/svelte/icons/flip-vertical-2';
	import FoldHorizontalIcon from '@lucide/svelte/icons/fold-horizontal';
	import Grid3x3Icon from '@lucide/svelte/icons/grid-3x3';
	import MaximizeIcon from '@lucide/svelte/icons/maximize';
	import PaintBucketIcon from '@lucide/svelte/icons/paint-bucket';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PipetteIcon from '@lucide/svelte/icons/pipette';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Redo2Icon from '@lucide/svelte/icons/redo-2';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import RotateCwIcon from '@lucide/svelte/icons/rotate-cw';
	import ScissorsIcon from '@lucide/svelte/icons/scissors';
	import ShapesIcon from '@lucide/svelte/icons/shapes';
	import ShrinkIcon from '@lucide/svelte/icons/shrink';
	import SlashIcon from '@lucide/svelte/icons/slash';
	import SquareIcon from '@lucide/svelte/icons/square';
	import StampIcon from '@lucide/svelte/icons/stamp';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import Undo2Icon from '@lucide/svelte/icons/undo-2';
	import ZoomInIcon from '@lucide/svelte/icons/zoom-in';
	import ZoomOutIcon from '@lucide/svelte/icons/zoom-out';
	import AvatarParts from '#lib/components/AvatarParts.svelte';
	import DitherIcon from '#lib/components/DitherIcon.svelte';
	import FrameThumb from '#lib/components/FrameThumb.svelte';
	import SaveAsAvatar from '#lib/components/SaveAsAvatar.svelte';
	import StampGallery from '#lib/components/StampGallery.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import ToolButton from '#lib/components/ToolButton.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { focus } from '#lib/focus.svelte.ts';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';
	import { help, helpAttrs } from '#lib/help.svelte.ts';
	import { HELP } from '#lib/pixel-help.ts';
	import { textPiece, TEXT_MAX } from '#lib/pixel-font.ts';
	import { stampCategories, type Stamp } from '#lib/stamps.ts';
	import {
		boxBetween,
		clearBox,
		copyBox,
		flipAcross,
		flipDown,
		fitPiece,
		flipPiece,
		floodFill,
		gradientStops,
		gradientValue,
		growPiece,
		lineCells,
		MAX_COLOURS,
		flattenLayers,
		MAX_FRAMES,
		MAX_LAYERS,
		packRle,
		unpackRle,
		packPixels,
		pieceFromRgba,
		PALETTE_PRESETS,
		putPiece,
		rectCells,
		shapeCells,
		SHAPES,
		shrinkPiece,
		slide,
		sprayCells,
		turnClockwise,
		turnPiece,
		unpackPixels,
		type Box,
		type Cell,
		type Piece,
		type PixelData,
		type PixelLayer,
		type ShapeKind
	} from '#lib/pixel.ts';

	let {
		initial,
		readonly,
		title,
		canAvatar = false
	}: { initial: PixelData; readonly: boolean; title: string; canAvatar?: boolean } = $props();

	// ---- the picture ----
	// svelte-ignore state_referenced_locally
	const { w, h } = initial;
	// svelte-ignore state_referenced_locally
	let palette = $state<string[]>([...initial.palette]);
	// The pixel numbers are changed in place (for speed), so `version` counts the changes and tells
	// the screen to redraw
	// A picture can have several frames (an animation) and several layers (see through sheets that
	// are put one on top of another). Every layer in every frame is a list of numbers like the one
	// above: `cels[frame][layer]`, with the bottom layer first. `pixels` is the layer being drawn on
	// in the frame being drawn on, and it is the only list that changes while drawing. When another
	// frame or layer is picked, `pixels` is stored back into `cels` and the other one is loaded.
	// svelte-ignore state_referenced_locally
	let layers = $state<PixelLayer[]>(
		initial.layers
			? initial.layers.map((item) => ({ ...item }))
			: [{ name: 'Layer 1', visible: true, locked: false }]
	);
	// svelte-ignore state_referenced_locally
	const cels: Uint8Array[][] = initial.frames.map((item) => {
		if (initial.layers && item.cels) {
			return item.cels.map((text) => unpackRle(text, w * h) ?? new Uint8Array(w * h));
		}
		return [unpackPixels(item.pixels) ?? new Uint8Array(w * h)];
	});
	// svelte-ignore state_referenced_locally
	let frameMs = $state<number[]>(initial.frames.map((item) => item.ms));
	let frame = $state(0);
	// The layer being drawn on
	let layer = $state(0);
	let frameCount = $state(cels.length);
	let frameIndexes = $derived(Array.from({ length: frameCount }, (_unused, index) => index));
	// Counts changes to the frames' order, number or contents apart from the one being drawn on, so
	// the small pictures in the frames strip know when to redraw
	let structure = $state(0);
	const pixels = cels[0][0].slice();
	let version = $state(0);
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));

	// Puts the working list back where it belongs, and loads it again from there
	const store = (): void => {
		cels[frame][layer] = pixels.slice();
	};
	const load = (): void => {
		pixels.set(cels[frame][layer]);
	};

	// Every layer of every frame as it is now (the working list stands in for the one it is a copy of)
	const allCels = (): Uint8Array[][] =>
		cels.map((list, index) =>
			list.map((cel, at) => (index === frame && at === layer ? pixels : cel))
		);

	// The layers of one frame, with the floating piece on the layer being drawn on
	const celsOf = (index: number): Uint8Array[] =>
		cels[index].map((cel, at) => (index === frame && at === layer ? composite() : cel));

	// One frame as the flat picture people see: the visible layers put together
	const flatAt = (index: number): Uint8Array =>
		layers.length === 1
			? celsOf(index)[0]
			: flattenLayers(
					celsOf(index),
					layers.map((item) => item.visible)
				);

	// Saving works out text for every cel, so the ones that have not changed are remembered
	const packed = new WeakMap<Uint8Array, string>();
	let flatPacked: Record<string, string> = {};
	let flatCount = 0;
	const packCel = (cel: Uint8Array, rle: boolean, working: boolean): string => {
		if (working) return rle ? packRle(cel) : packPixels(cel);
		let text = packed.get(cel);
		if (text === undefined) {
			text = rle ? packRle(cel) : packPixels(cel);
			packed.set(cel, text);
		}
		return text;
	};

	// What gets saved. Reading `version` makes this update after every change.
	let serialized = $derived.by(() => {
		void version;
		const many = layers.length > 1;
		const visible = layers.map((item) => item.visible);
		const key = visible.join();
		return JSON.stringify({
			w,
			h,
			palette,
			...(many ? { layers: layers.map((item) => ({ ...item })) } : {}),
			frames: allCels().map((list, index) => {
				if (!many) {
					return { pixels: packCel(list[0], false, index === frame), ms: frameMs[index] };
				}
				const texts = list.map((cel, at) => packCel(cel, true, index === frame && at === layer));
				// The flat picture is only worked out again when one of its layers changed
				const id = `${key}|${texts.join('|')}`;
				let flat = flatPacked[id];
				if (flat === undefined) {
					flat = packPixels(flattenLayers(list, visible));
					if (flatCount > 300) {
						flatPacked = {};
						flatCount = 0;
					}
					flatPacked[id] = flat;
					flatCount += 1;
				}
				return { pixels: flat, ms: frameMs[index], cels: texts };
			})
		});
	});
	let dirty = $derived(!readonly && serialized !== saved);

	// ---- tools ----
	// Each tool: its name, its key, its icon and its help text. `group` puts a gap between the
	// kinds of tool in the strip.
	const tools = [
		{ id: 'pencil', label: 'Pencil', key: 'b', icon: PencilIcon, help: HELP.pencil, group: 1 },
		{ id: 'eraser', label: 'Eraser', key: 'e', icon: EraserIcon, help: HELP.eraser, group: 1 },
		{ id: 'fill', label: 'Fill', key: 'g', icon: PaintBucketIcon, help: HELP.fill, group: 1 },
		{ id: 'dither', label: 'Dither', key: 'd', icon: DitherIcon, help: HELP.dither, group: 1 },
		{ id: 'spray', label: 'Spray can', key: 'a', icon: SprayCanIcon, help: HELP.spray, group: 1 },
		{ id: 'gradient', label: 'Gradient', key: 'h', icon: BlendIcon, help: HELP.gradient, group: 1 },
		{ id: 'line', label: 'Line', key: 'l', icon: SlashIcon, help: HELP.line, group: 2 },
		{ id: 'rect', label: 'Rectangle', key: 'r', icon: SquareIcon, help: HELP.rect, group: 2 },
		{ id: 'shape', label: 'Shape', key: 's', icon: ShapesIcon, help: HELP.shape, group: 2 },
		{ id: 'stamp', label: 'Stamp', key: 't', icon: StampIcon, help: HELP.stamp, group: 2 },
		{ id: 'text', label: 'Text', key: 'k', icon: TypeIcon, help: HELP.text, group: 2 },
		{ id: 'select', label: 'Select', key: 'm', icon: BoxSelectIcon, help: HELP.select, group: 3 },
		{
			id: 'picker',
			label: 'Colour picker',
			key: 'i',
			icon: PipetteIcon,
			help: HELP.picker,
			group: 3
		}
	] as const;
	type Tool = (typeof tools)[number]['id'];

	let tool = $state<Tool>('pencil');
	// The colour being drawn with: 0 is see through, 1 is the first colour in the palette, and so on
	let current = $state(1);
	// The second colour: drawn with the right mouse button. It starts see through, so the right
	// button rubs out until a colour is chosen for it.
	let secondary = $state(0);
	// The colour the stroke in progress paints with (the first or the second colour)
	let stroke = 1;
	let mirror = $state(false);
	let filled = $state(false);
	let shape = $state<ShapeKind>('ellipse');
	// Spray can: how wide, and how much paint comes out
	let sprayRadius = $state(4);
	let sprayAmount = $state(40);
	// Gradient: how many colours it goes through (2 is just the two colours you picked)
	let gradientSteps = $state(2);
	// Text: what to write, and how big
	let textValue = $state('');
	let textScale = $state(1);
	// A short message from the tool in use, shown in the options bar
	let toolMessage = $state('');
	const stampGroups = stampCategories();
	let showGrid = $state(true);
	// The size of one pixel on screen. It starts as big as fits the space (see `fit`).
	const zooms = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64];
	let zoom = $state(8);
	// The size of the box the picture sits in, measured by the browser
	let areaWidth = $state(0);
	let areaHeight = $state(0);
	let area = $state<HTMLElement>();
	let fitted = false;
	let scale = $state(8);
	let hover = $state('');

	// ---- undo and redo (the last 50 changes) ----
	// Each step remembers the pixels and the palette, so changing to a ready-made palette can be
	// undone too.
	// `all` is only there for changes to the frames and layers themselves (adding, deleting, moving,
	// timing, merging), which need everything remembered
	type Snap = {
		pixels: Uint8Array;
		palette: string[];
		frame: number;
		layer: number;
		all?: { cels: Uint8Array[][]; ms: number[]; layers: PixelLayer[] };
	};
	let undoStack: Snap[] = [];
	let redoStack: Snap[] = [];
	let canUndo = $state(false);
	let canRedo = $state(false);

	const snap = (everything = false): Snap => ({
		pixels: pixels.slice(),
		palette: [...palette],
		frame,
		layer,
		all: everything
			? {
					cels: allCels().map((list) => list.map((cel) => cel.slice())),
					ms: [...frameMs],
					layers: layers.map((item) => ({ ...item }))
				}
			: undefined
	});

	function restore(from: Snap): void {
		if (from.all) {
			cels.splice(0, cels.length, ...from.all.cels.map((list) => list.map((cel) => cel.slice())));
			layers = from.all.layers.map((item) => ({ ...item }));
			frameMs = [...from.all.ms];
			frameCount = cels.length;
			frame = from.frame;
			layer = from.layer;
			structure += 1;
		} else if (from.frame !== frame || from.layer !== layer) {
			// The change was on another frame or layer: go back to it
			store();
			frame = from.frame;
			layer = from.layer;
			structure += 1;
		}
		pixels.set(from.pixels);
		palette = [...from.palette];
		current = Math.min(current, palette.length);
		secondary = Math.min(secondary, palette.length);
		version += 1;
	}

	function remember(before: Snap): void {
		// Nothing changed (such as a click on a pixel that was already that colour): nothing to undo
		const samePalette = before.palette.join() === palette.join();
		if (
			before.frame === frame &&
			before.layer === layer &&
			samePalette &&
			before.pixels.every((value, index) => value === pixels[index])
		)
			return;
		undoStack.push(before);
		if (undoStack.length > 50) undoStack.shift();
		redoStack = [];
		canUndo = true;
		canRedo = false;
	}

	function undo(): void {
		commitFloat();
		const previous = undoStack.pop();
		if (!previous) return;
		redoStack.push(snap(Boolean(previous.all)));
		restore(previous);
		canUndo = undoStack.length > 0;
		canRedo = true;
	}

	function redo(): void {
		commitFloat();
		const next = redoStack.pop();
		if (!next) return;
		undoStack.push(snap(Boolean(next.all)));
		restore(next);
		canUndo = true;
		canRedo = redoStack.length > 0;
	}

	// ---- frames ----
	// Changes to the frames themselves are remembered with every frame, so they can be undone.
	function rememberFrames(before: Snap): void {
		undoStack.push(before);
		if (undoStack.length > 50) undoStack.shift();
		redoStack = [];
		canUndo = true;
		canRedo = false;
		version += 1;
		structure += 1;
	}

	function gotoFrame(index: number): void {
		if (index === frame || index < 0 || index >= frameCount) return;
		playing = false;
		commitFloat();
		selection = null;
		store();
		frame = index;
		load();
		structure += 1;
		version += 1;
	}

	// Adds a frame after this one: empty, or a copy of this one
	function addFrame(copyThis: boolean): void {
		if (readonly || frameCount >= MAX_FRAMES) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		const fresh = layers.map((_unused, at) =>
			copyThis ? cels[frame][at].slice() : new Uint8Array(w * h)
		);
		cels.splice(frame + 1, 0, fresh);
		frameMs.splice(frame + 1, 0, frameMs[frame]);
		frameCount += 1;
		frame += 1;
		load();
		rememberFrames(was);
	}

	function deleteFrame(): void {
		if (readonly || frameCount < 2) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		cels.splice(frame, 1);
		frameMs.splice(frame, 1);
		frameCount -= 1;
		frame = Math.min(frame, frameCount - 1);
		load();
		rememberFrames(was);
	}

	// Swaps this frame with the one before (-1) or after (1) it
	function moveFrame(direction: -1 | 1): void {
		const other = frame + direction;
		if (readonly || other < 0 || other >= frameCount) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		[cels[frame], cels[other]] = [cels[other], cels[frame]];
		[frameMs[frame], frameMs[other]] = [frameMs[other], frameMs[frame]];
		frame = other;
		rememberFrames(was);
	}

	// How long a frame shows. Never less than 100 thousandths of a second: faster flashing can harm
	// people who are sensitive to it.
	const MIN_MS = 100;
	const MAX_MS = 5000;
	function setTime(value: number): void {
		if (readonly || !Number.isFinite(value)) return;
		const time = Math.min(MAX_MS, Math.max(MIN_MS, Math.round(value)));
		if (time === frameMs[frame]) return;
		const was = snap(true);
		frameMs[frame] = time;
		rememberFrames(was);
	}

	// ---- layers ----
	// Whether the layer being drawn on can be changed. If not, says why.
	function editable(): boolean {
		if (readonly) return false;
		const item = layers[layer];
		if (!item.visible) {
			toolMessage = 'This layer is hidden. Show it (the eye) to draw on it.';
			return false;
		}
		if (item.locked) {
			toolMessage = 'This layer is locked. Unlock it (the padlock) to draw on it.';
			return false;
		}
		return true;
	}

	// The number to use in the name of the next layer: one more than the biggest so far
	const nextLayerName = (): string => {
		const numbers = layers.map((item) => Number(/^Layer (\d+)$/.exec(item.name)?.[1] ?? 0));
		return `Layer ${Math.max(layers.length, ...numbers) + 1}`;
	};

	function selectLayer(index: number): void {
		if (index === layer || index < 0 || index >= layers.length) return;
		commitFloat();
		selection = null;
		store();
		layer = index;
		load();
		toolMessage = '';
		structure += 1;
		version += 1;
	}

	// A new empty layer on top of the one being drawn on (in every frame)
	function addLayer(): void {
		if (readonly || layers.length >= MAX_LAYERS) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		const at = layer + 1;
		layers.splice(at, 0, { name: nextLayerName(), visible: true, locked: false });
		for (const list of cels) list.splice(at, 0, new Uint8Array(w * h));
		layer = at;
		load();
		rememberFrames(was);
	}

	function deleteLayer(): void {
		if (readonly || layers.length < 2) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		layers.splice(layer, 1);
		for (const list of cels) list.splice(layer, 1);
		layer = Math.min(layer, layers.length - 1);
		load();
		rememberFrames(was);
	}

	// Moves the layer up (1) or down (-1) in the pile
	function moveLayer(direction: -1 | 1): void {
		const other = layer + direction;
		if (readonly || other < 0 || other >= layers.length) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		[layers[layer], layers[other]] = [layers[other], layers[layer]];
		for (const list of cels) [list[layer], list[other]] = [list[other], list[layer]];
		layer = other;
		load();
		rememberFrames(was);
	}

	// Joins this layer onto the one below it, in every frame: the pictures are put together and
	// this layer goes away
	function mergeDown(): void {
		if (readonly || layer === 0) return;
		playing = false;
		commitFloat();
		const was = snap(true);
		store();
		for (const list of cels) {
			const top = list[layer];
			const bottom = list[layer - 1];
			for (let index = 0; index < top.length; index += 1) {
				if (top[index] !== 0) bottom[index] = top[index];
			}
			list.splice(layer, 1);
		}
		layers.splice(layer, 1);
		layer -= 1;
		load();
		rememberFrames(was);
	}

	function toggleVisible(index: number): void {
		if (readonly) return;
		commitFloat();
		layers[index].visible = !layers[index].visible;
		version += 1;
		structure += 1;
	}

	function toggleLocked(index: number): void {
		if (readonly) return;
		commitFloat();
		layers[index].locked = !layers[index].locked;
		version += 1;
	}

	// ---- playing the animation ----
	let playing = $state(false);
	let playAt = $state(0);
	let onion = $state(false);

	// The frame to show on screen: the one being played, or the one being drawn on
	const shown = (): Uint8Array => (playing ? flatAt(playAt) : flatAt(frame));
	// The picture for a frame's small picture. `changes` is only there so the screen asks again
	// when the frames change.
	const thumbPixels = (index: number, changes: number): Uint8Array =>
		changes >= 0 ? flatAt(index) : flatAt(frame);

	function togglePlay(): void {
		if (playing) {
			playing = false;
			return;
		}
		commitFloat();
		selection = null;
		playAt = frame;
		playing = true;
	}

	$effect(() => {
		if (!playing) return;
		let timer: ReturnType<typeof setTimeout>;
		let at = untrack(() => playAt);
		const step = (): void => {
			timer = setTimeout(() => {
				at = (at + 1) % frameCount;
				playAt = at;
				step();
			}, frameMs[at]);
		};
		step();
		return () => clearTimeout(timer);
	});

	// ---- a selection, and a piece being moved ----
	// A selected box can be dragged. While it is being moved it is "floating" above the picture: the
	// picture has a see through hole where it was, and the piece is added back when it is let go of
	// (or when anything else is done).
	let selection = $state.raw<Box | null>(null);
	let floating = $state.raw<{ piece: Piece; x: number; y: number } | null>(null);
	// The picture as it was before the piece was lifted, for undo
	let liftBefore: Snap | undefined;
	// What copy and paste use. It lives only in this editor.
	let clipboard: Piece | undefined;

	// The picture with the floating piece added: this is what is drawn and saved
	function composite(): Uint8Array {
		if (!floating) return pixels;
		const out = pixels.slice();
		putPiece(out, w, h, floating.piece, floating.x, floating.y);
		return out;
	}

	function commitFloat(): void {
		if (!floating) return;
		putPiece(pixels, w, h, floating.piece, floating.x, floating.y);
		floating = null;
		floatCancels = false;
		if (liftBefore) remember(liftBefore);
		liftBefore = undefined;
		version += 1;
	}

	// A piece that was just added (a stamp or text) can be cancelled with Esc, because it has not
	// taken anything away from the picture. Pieces lifted from the picture (select, move) are put
	// down by Esc instead.
	let floatCancels = $state(false);

	function cancelFloat(): void {
		if (!floating) return;
		// Put the colours back as they were (a stamp may have added some)
		if (liftBefore) palette = [...liftBefore.palette];
		floating = null;
		liftBefore = undefined;
		selection = null;
		floatCancels = false;
		version += 1;
	}

	function applyFloat(): void {
		commitFloat();
		selection = null;
		floatCancels = false;
	}

	// Puts a new piece on the picture as a floating piece, to be dragged into place
	function place(piece: Piece, left: number, top: number, newColours?: string[]): void {
		if (!editable()) return;
		commitFloat();
		liftBefore = snap();
		if (newColours) palette = newColours;
		floating = { piece, x: left, y: top };
		selection = { x: left, y: top, w: piece.w, h: piece.h };
		floatCancels = true;
		tool = 'select';
		version += 1;
	}

	// Flip, turn or resize the floating piece. The top left corner stays where it is.
	function changeFloat(change: (piece: Piece) => Piece | undefined): void {
		if (!floating) return;
		const next = change(floating.piece);
		if (!next) return;
		floating = { piece: next, x: floating.x, y: floating.y };
		selection = { x: floating.x, y: floating.y, w: next.w, h: next.h };
		version += 1;
	}

	function pickStamp(item: Stamp): void {
		if (readonly) return;
		toolMessage = '';
		if (item.tint) {
			if (current === 0) {
				toolMessage = 'Pick a colour first: this stamp is drawn in it.';
				return;
			}
			const piece = {
				w: item.w,
				h: item.h,
				cells: item.cells.map((value) => (value ? current : 0))
			};
			place(
				piece,
				Math.max(0, Math.floor((w - piece.w) / 2)),
				Math.max(0, Math.floor((h - piece.h) / 2))
			);
		} else {
			const fitted = fitPiece(item.cells, item.w, item.h, item.palette, palette);
			place(
				fitted.piece,
				Math.max(0, Math.floor((w - item.w) / 2)),
				Math.max(0, Math.floor((h - item.h) / 2)),
				fitted.palette
			);
			if (fitted.approximated) {
				toolMessage = `The picture is full of colours, so some of the stamp's colours were changed to the nearest ones.`;
			}
		}
		if (!toolMessage) toolMessage = 'Drag it where you want it. Enter puts it down, Esc cancels.';
	}

	function placeText(cell: Cell): void {
		toolMessage = '';
		if (current === 0) {
			toolMessage = 'Pick a colour first: the text is drawn in it.';
			return;
		}
		const piece = textPiece(textValue, current, textScale);
		if (!piece) {
			toolMessage = 'Type some text first.';
			return;
		}
		place(piece, cell[0], cell[1]);
		toolMessage = 'Drag it where you want it. Enter puts it down, Esc cancels.';
	}

	function lift(box: Box): void {
		floatCancels = false;
		liftBefore = snap();
		floating = { piece: copyBox(pixels, w, box), x: box.x, y: box.y };
		clearBox(pixels, w, box);
		version += 1;
	}

	function copy(): void {
		if (floating) clipboard = floating.piece;
		else if (selection) clipboard = copyBox(pixels, w, selection);
	}

	function removeSelected(): void {
		if (!editable()) return;
		if (floating) {
			floating = null;
			if (liftBefore) remember(liftBefore);
			liftBefore = undefined;
		} else if (selection) {
			const before = snap();
			clearBox(pixels, w, selection);
			remember(before);
		}
		selection = null;
		version += 1;
	}

	function cut(): void {
		copy();
		removeSelected();
	}

	function paste(): void {
		if (!clipboard || !editable()) return;
		commitFloat();
		liftBefore = snap();
		floating = { piece: clipboard, x: 0, y: 0 };
		selection = { x: 0, y: 0, w: clipboard.w, h: clipboard.h };
		tool = 'select';
		version += 1;
	}

	// ---- drawing on the canvas ----
	let canvas = $state<HTMLCanvasElement>();
	let preview = $state<HTMLCanvasElement>();

	// Turns '#rrggbb' into three numbers
	function rgb(colour: string): [number, number, number] {
		return [
			parseInt(colour.slice(1, 3), 16),
			parseInt(colour.slice(3, 5), 16),
			parseInt(colour.slice(5, 7), 16)
		];
	}

	// Paints the list of numbers onto a canvas, one canvas pixel for each picture pixel. The browser
	// scales it up with sharp edges (see the `pixelated` class on the canvas).
	function paintCanvas(
		target: HTMLCanvasElement | undefined,
		flat: Uint8Array,
		behind?: Uint8Array
	): void {
		const context = target?.getContext('2d');
		if (!context) return;
		const image = context.createImageData(w, h);
		const colours = palette.map(rgb);
		for (let index = 0; index < flat.length; index += 1) {
			const value = flat[index];
			if (value === 0) {
				// Onion skin: the frame before, faintly, where this frame is empty
				const faint = behind?.[index] ?? 0;
				if (faint > 0) image.data.set([...colours[faint - 1], 80], index * 4);
				continue;
			}
			const [red, green, blue] = colours[value - 1];
			image.data.set([red, green, blue, 255], index * 4);
		}
		context.putImageData(image, 0, 0);
	}

	$effect(() => {
		void version;
		void frame;
		const flat = shown();
		const behind = !playing && onion && frame > 0 ? flatAt(frame - 1) : undefined;
		paintCanvas(canvas, flat, behind);
		paintCanvas(preview, flat);
	});

	// Which cell of the picture a pointer is over (or the nearest cell, if it is just outside)
	function cellAt(event: PointerEvent): Cell {
		const box = (canvas as HTMLCanvasElement).getBoundingClientRect();
		const x = Math.floor(((event.clientX - box.left) / box.width) * w);
		const y = Math.floor(((event.clientY - box.top) / box.height) * h);
		return [Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, y))];
	}

	// The biggest whole number of screen pixels per picture pixel that still fits the space
	function fit(): void {
		const room = Math.min(areaWidth, areaHeight) - 32;
		zoom = Math.min(64, Math.max(1, Math.floor(room / w)));
	}

	// The first time the space is measured, fit the picture to it
	$effect(() => {
		if (!fitted && areaWidth > 0 && areaHeight > 0) {
			fitted = true;
			fit();
		}
	});

	// Going into or out of focus mode changes the space, so fit the picture to it again
	$effect(() => {
		void focus.on;
		const timer = setTimeout(fit, 60);
		return () => clearTimeout(timer);
	});

	function zoomBy(direction: 1 | -1): void {
		const next =
			direction === 1
				? zooms.find((step) => step > zoom)
				: [...zooms].reverse().find((step) => step < zoom);
		if (next) zoom = next;
	}

	// Ctrl and the mouse wheel zoom. This needs a listener that may cancel the page's own zoom, which
	// the usual onwheel attribute can't do.
	$effect(() => {
		const box = area;
		if (!box) return;
		const wheel = (event: WheelEvent): void => {
			if (!event.ctrlKey && !event.metaKey) return;
			event.preventDefault();
			zoomBy(event.deltaY < 0 ? 1 : -1);
		};
		box.addEventListener('wheel', wheel, { passive: false });
		return () => box.removeEventListener('wheel', wheel);
	});

	// Moving round a zoomed picture: hold Space and drag, or drag with the middle button
	let spaceDown = $state(false);
	let panning: { x: number; y: number; left: number; top: number } | undefined;

	// Sets one cell, and its mirror image if the mirror is on. Cells outside the picture are ignored.
	// With `pattern` on, only every other cell (a chessboard pattern) is set, which makes shading.
	function setCell(x: number, y: number, value: number, pattern: boolean): void {
		if (x < 0 || x >= w || y < 0 || y >= h) return;
		if (pattern && (x + y) % 2 !== 0) return;
		pixels[y * w + x] = value;
	}

	function put([x, y]: Cell, value: number, pattern = false): void {
		setCell(x, y, value, pattern);
		if (mirror) setCell(w - 1 - x, y, value, pattern);
	}

	let drawing = false;
	let start: Cell = [0, 0];
	let last: Cell = [0, 0];
	// The picture as it was when this stroke began
	let before: Snap = { pixels: new Uint8Array(0), palette: [], frame: 0, layer: 0 };
	// When moving a selection: where it was grabbed and where the piece was then
	let grab: Cell = [0, 0];
	let grabbed: Cell = [0, 0];
	let moving = false;
	// The two colours of the gradient being drawn
	let gradientFrom = 0;
	let gradientTo = 0;

	// The spray can keeps spraying where it is while the button is held down
	let sprayAt: Cell = [0, 0];
	let sprayTimer: ReturnType<typeof setInterval> | undefined;

	function puff(): void {
		for (const cell of sprayCells(sprayAt, sprayRadius, (sprayAmount / 100) * 0.15, Math.random)) {
			put(cell, stroke);
		}
		version += 1;
	}

	function startSpray(cell: Cell): void {
		sprayAt = cell;
		clearInterval(sprayTimer);
		sprayTimer = setInterval(puff, 40);
	}

	function stopSpray(): void {
		clearInterval(sprayTimer);
		sprayTimer = undefined;
	}

	// The colour a stroke paints with: the eraser always paints see through
	const paintValue = (): number => (tool === 'eraser' ? 0 : stroke);

	const inside = (box: Box | null, [x, y]: Cell): boolean =>
		box !== null && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;

	function down(event: PointerEvent): void {
		if (!canvas) return;
		if ((event.button === 1 || spaceDown) && area) {
			canvas.setPointerCapture(event.pointerId);
			panning = { x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop };
			return;
		}
		if (readonly) return;
		if (playing) {
			// A click on the picture stops the animation
			playing = false;
			return;
		}
		const cell = cellAt(event);
		// Alt and click: pick the colour under the pointer, whatever the tool
		if (event.altKey && event.button === 0) {
			current = flatAt(frame)[cell[1] * w + cell[0]];
			return;
		}
		if (!editable()) return;
		// The left button draws with the first colour, the right button with the second
		if (event.button !== 0 && !(event.button === 2 && tool !== 'select')) return;
		stroke = event.button === 2 ? secondary : current;
		if (tool !== 'select') commitFloat();
		if (tool === 'picker') {
			current = flatAt(frame)[cell[1] * w + cell[0]];
			tool = 'pencil';
			return;
		}
		if (tool === 'text') {
			placeText(cell);
			return;
		}
		canvas.setPointerCapture(event.pointerId);
		if (tool === 'select') {
			drawing = true;
			start = cell;
			if (inside(selection, cell)) {
				// Drag the selected box: lift it first if it is not floating yet
				if (!floating && selection) lift(selection);
				moving = true;
				grab = cell;
				grabbed = floating ? [floating.x, floating.y] : [0, 0];
			} else {
				commitFloat();
				moving = false;
				selection = boxBetween(cell, cell);
			}
			return;
		}
		before = snap();
		last = cell;
		start = cell;
		if (tool === 'fill') {
			floodFill(pixels, w, h, cell, stroke);
			remember(before);
			version += 1;
			return;
		}
		if (tool === 'stamp') {
			// Stamps are picked in the gallery beside the picture
			return;
		}
		if (tool === 'gradient') {
			// From the colour being used to the other one; the right button goes the other way
			gradientFrom = stroke;
			gradientTo = stroke === current ? secondary : current;
		}
		drawing = true;
		if (tool === 'spray') startSpray(cell);
		move(event);
	}

	function move(event: PointerEvent): void {
		const cell = cellAt(event);
		hover = `${cell[0] + 1}, ${cell[1] + 1}`;
		if (panning && area) {
			area.scrollLeft = panning.left - (event.clientX - panning.x);
			area.scrollTop = panning.top - (event.clientY - panning.y);
			return;
		}
		if (!drawing) return;
		if (tool === 'select') {
			if (moving && floating) {
				const x = grabbed[0] + cell[0] - grab[0];
				const y = grabbed[1] + cell[1] - grab[1];
				floating = { piece: floating.piece, x, y };
				selection = { x, y, w: floating.piece.w, h: floating.piece.h };
			} else {
				selection = boxBetween(start, cell);
			}
			version += 1;
			return;
		}
		if (tool === 'spray') {
			sprayAt = cell;
			puff();
			return;
		}
		if (tool === 'gradient') {
			// Start again from the picture as it was, so the line can be dragged. It fills the
			// selected box, or the whole picture if nothing is selected.
			pixels.set(before.pixels);
			if (cell[0] !== start[0] || cell[1] !== start[1]) {
				const area = selection ?? { x: 0, y: 0, w, h };
				const stops = gradientStops(palette, gradientFrom, gradientTo, gradientSteps);
				for (let y = area.y; y < area.y + area.h; y += 1) {
					for (let x = area.x; x < area.x + area.w; x += 1) {
						pixels[y * w + x] = gradientValue(stops, start, cell, [x, y]);
					}
				}
			}
			version += 1;
			return;
		}
		if (tool === 'pencil' || tool === 'eraser' || tool === 'dither') {
			// A line from the last cell, so a fast stroke has no gaps
			for (const step of lineCells(last, cell)) put(step, paintValue(), tool === 'dither');
			last = cell;
		} else {
			// Line, rectangle and shape: start again from the picture as it was, so the shape can be
			// dragged
			pixels.set(before.pixels);
			const cells =
				tool === 'line'
					? lineCells(start, cell)
					: tool === 'rect'
						? rectCells(start, cell, filled)
						: shapeCells(shape, start, cell, filled);
			for (const step of cells) put(step, stroke);
		}
		version += 1;
	}

	function up(): void {
		panning = undefined;
		stopSpray();
		if (!drawing) return;
		drawing = false;
		// Selecting and moving are remembered when the piece is put down, not here
		if (tool !== 'select') remember(before);
	}

	// ---- changing the whole picture ----
	// Changes every layer of this frame, so the layers stay lined up
	function transform(change: (from: Uint8Array) => Uint8Array): void {
		if (readonly) return;
		commitFloat();
		const was = snap(true);
		store();
		cels[frame] = cels[frame].map((cel) => change(cel));
		load();
		rememberFrames(was);
	}

	// Draws a finished avatar from the parts panel onto the picture (all 64 × 64 of it). It can be
	// undone, and then the picture can be drawn on as usual.
	function useParts(result: { palette: string[]; pixels: Uint8Array }): void {
		if (w !== 64 || h !== 64 || !editable()) return;
		commitFloat();
		const was = snap();
		// The avatar's colours join the picture's palette (the nearest is used if it is full), so
		// other frames keep their colours
		const fitted = fitPiece(result.pixels, w, h, result.palette, palette);
		palette = fitted.palette;
		pixels.set(fitted.piece.cells);
		current = Math.min(current, palette.length);
		remember(was);
		version += 1;
		toolMessage = fitted.approximated
			? 'The picture is full of colours, so some were changed to the nearest ones.'
			: '';
	}

	// ---- import a PNG ----
	// The file is read here in the browser and redrawn as pixels. It is never sent anywhere or kept.
	let importMessage = $state('');
	let importInput = $state<HTMLInputElement>();
	const MAX_IMPORT_BYTES = 200 * 1024;

	async function importPng(file: File | undefined): Promise<void> {
		importMessage = '';
		if (!file || !editable()) return;
		if (file.type !== 'image/png') {
			importMessage = 'Please pick a PNG picture.';
			return;
		}
		if (file.size > MAX_IMPORT_BYTES) {
			importMessage = 'That file is too big for pixel art. Use a small picture.';
			return;
		}
		try {
			const bitmap = await createImageBitmap(file);
			if (bitmap.width > w || bitmap.height > h) {
				importMessage = `That picture is ${bitmap.width} × ${bitmap.height}. It can be at most ${w} × ${h}, the size of your picture.`;
				bitmap.close();
				return;
			}
			const scratch = document.createElement('canvas');
			scratch.width = bitmap.width;
			scratch.height = bitmap.height;
			const context = scratch.getContext('2d', { willReadFrequently: true });
			if (!context) return;
			context.drawImage(bitmap, 0, 0);
			const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
			bitmap.close();
			const result = pieceFromRgba(data, scratch.width, scratch.height, palette);
			if ('error' in result) {
				importMessage = result.error;
				return;
			}
			// Put it on the picture as a floating piece, so it can be dragged into place. The picture
			// as it was is kept for undo, palette included.
			commitFloat();
			liftBefore = snap();
			palette = result.palette;
			floating = { piece: result.piece, x: 0, y: 0 };
			selection = { x: 0, y: 0, w: result.piece.w, h: result.piece.h };
			tool = 'select';
			version += 1;
			importMessage = 'Drag it where you want it.';
		} catch {
			importMessage = 'That file could not be read as a picture.';
		}
	}

	function usePreset(id: string): void {
		const preset = PALETTE_PRESETS.find((item) => item.id === id);
		if (!preset || readonly) return;
		commitFloat();
		const was = snap();
		// Replaces the first 16 colours; any colours added after those stay
		palette = [...preset.colours, ...palette.slice(preset.colours.length)];
		remember(was);
	}

	// ---- palette ----
	// The border of a colour in the palette: solid for the first colour, dashed for the second
	const ring = (index: number): string =>
		current === index
			? 'border-accent'
			: secondary === index
				? 'border-dashed border-accent'
				: 'border-muted/50';

	// Swaps the first and second colour
	function swapColours(): void {
		[current, secondary] = [secondary, current];
	}

	function resetColours(): void {
		current = Math.min(1, palette.length);
		secondary = 0;
	}

	function changeColour(value: string): void {
		if (current > 0) palette[current - 1] = value.toLowerCase();
	}

	function addColour(): void {
		if (palette.length >= MAX_COLOURS) return;
		palette.push('#ffffff');
		current = palette.length;
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();

	function save(): void {
		if (!readonly) saver?.save();
	}

	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});

	// ---- download as PNG ----
	function download(): void {
		if (!canvas) return;
		const big = document.createElement('canvas');
		big.width = w * scale;
		big.height = h * scale;
		const context = big.getContext('2d');
		if (!context) return;
		// Sharp edges, not blurred, when making it bigger
		context.imageSmoothingEnabled = false;
		context.drawImage(canvas, 0, 0, big.width, big.height);
		big.toBlob((blob) => {
			if (!blob) return;
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = `${title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'pixel-art'}.png`;
			link.click();
			URL.revokeObjectURL(link.href);
		}, 'image/png');
	}

	// ---- keys ----
	function keydown(event: KeyboardEvent): void {
		const target = event.target as HTMLElement;
		const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName);
		const command = event.ctrlKey || event.metaKey;
		const key = event.key.toLowerCase();
		if (command && key === 's') {
			event.preventDefault();
			save();
		} else if (typing) {
			return;
		} else if (key === 'escape') {
			// A new stamp or text is cancelled. Otherwise put down a selection; if there is none,
			// leave focus mode
			if (floatCancels && floating) {
				cancelFloat();
			} else if (selection || floating) {
				commitFloat();
				selection = null;
			} else if (!fullscreen.supported) focus.on = false;
		} else if (key === ' ') {
			// Space is for moving round the picture (and must not scroll the page)
			event.preventDefault();
			spaceDown = true;
		} else if (readonly) {
			return;
		} else if (command && key === 'z') {
			event.preventDefault();
			(event.shiftKey ? redo : undo)();
		} else if (command && key === 'y') {
			event.preventDefault();
			redo();
		} else if (command && key === 'a') {
			event.preventDefault();
			commitFloat();
			selection = { x: 0, y: 0, w, h };
			tool = 'select';
		} else if (command && selection && (key === 'c' || key === 'x')) {
			event.preventDefault();
			(key === 'c' ? copy : cut)();
		} else if (command && key === 'v' && clipboard) {
			event.preventDefault();
			paste();
		} else if ((key === 'delete' || key === 'backspace') && selection) {
			event.preventDefault();
			removeSelected();
		} else if (key === 'enter' && floating) {
			event.preventDefault();
			applyFloat();
		} else if (!command && key === 'x') {
			swapColours();
		} else if (!command) {
			const match = tools.find((item) => item.key === key);
			if (match) {
				tool = match.id;
				toolMessage = '';
			}
		}
	}

	function keyup(event: KeyboardEvent): void {
		if (event.key === ' ') spaceDown = false;
	}

	// In browser full screen the tool takes the whole window; when full screen ends (Esc, F11 or the
	// button) everything comes back. Where the browser can't do full screen, the button only hides
	// the header and footer.
	$effect(() => {
		if (fullscreen.supported) focus.on = fullscreen.on;
	});

	onMount(() => {
		help.init();
		fullscreen.init();
		// Focus mode belongs to this tool: leave it when the tool goes away
		return () => {
			focus.on = false;
			help.text = '';
			clearInterval(sprayTimer);
		};
	});

	const keysHelp = `B pencil, E eraser, G fill, D dither, A spray can, H gradient, L line, R rectangle, S shape, T stamp, K text, M select, I colour picker. Enter puts a stamp down. Ctrl+C, Ctrl+X, Ctrl+V and Delete work on a selection; Esc puts it down. Ctrl+Z undo, Ctrl+Y redo, Ctrl+S save. The left button draws with the first colour and the right button with the second; X swaps them. Alt+click picks a colour. Hold Space and drag to move round. Ctrl and scroll zooms.`;
	let toolLabel = $derived(tools.find((item) => item.id === tool)?.label ?? '');
	// Thin grey lines, one for each pixel, drawn over the canvas
	const line = 'rgba(128,128,128,0.4)';
	const gridLines = `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`;
	const checkerboard =
		'background: repeating-conic-gradient(#bbb 0% 25%, #fff 0% 50%) 0 0 / 16px 16px;';
</script>

{#snippet builder()}
	<AvatarParts onuse={useParts} />
{/snippet}

<svelte:window onkeydown={keydown} onkeyup={keyup} />

<Tooltip.Provider delayDuration={400}>
	<div
		class="flex flex-col border border-muted/30 bg-bg {focus.on
			? 'fixed inset-0 z-30'
			: 'rounded md:h-[max(32rem,calc(100dvh-12rem))]'}"
	>
		{#if !readonly}
			<!-- Options for the tool in use -->
			<div class="flex min-h-12 flex-wrap items-center gap-2 border-b border-muted/30 px-2 py-1">
				<span class="mr-2 font-bold">{toolLabel}</span>
				<ToolButton
					label="Mirror"
					help={HELP.mirror}
					active={mirror}
					onclick={() => (mirror = !mirror)}
				>
					<FoldHorizontalIcon class="size-5" />
				</ToolButton>
				{#if tool === 'rect' || tool === 'shape'}
					<label class="flex items-center gap-2" {...helpAttrs(HELP.filled)}>
						<input type="checkbox" bind:checked={filled} /> Filled
					</label>
				{/if}
				{#if tool === 'shape'}
					<select
						bind:value={shape}
						aria-label="Shape"
						class="rounded border border-muted/50 bg-bg px-2 py-1.5"
						{...helpAttrs(HELP.shapeKind)}
					>
						{#each SHAPES as item (item.id)}
							<option value={item.id}>{item.label}</option>
						{/each}
					</select>
				{/if}
				{#if tool === 'stamp'}
					<span class="text-sm text-muted">Pick a stamp in the gallery on the right.</span>
				{/if}
				{#if tool === 'spray'}
					<label class="flex items-center gap-2" {...helpAttrs(HELP.spraySize)}>
						Size
						<input type="range" min="1" max="10" bind:value={sprayRadius} class="w-24" />
					</label>
					<label class="flex items-center gap-2" {...helpAttrs(HELP.sprayAmount)}>
						Paint
						<input type="range" min="5" max="100" bind:value={sprayAmount} class="w-24" />
					</label>
				{/if}
				{#if tool === 'gradient'}
					<label class="flex items-center gap-2" {...helpAttrs(HELP.gradientSteps)}>
						Colours
						<select
							bind:value={gradientSteps}
							class="rounded border border-muted/50 bg-bg px-2 py-1.5"
						>
							{#each [2, 3, 4, 5, 6] as count (count)}
								<option value={count}>{count === 2 ? '2 (just yours)' : count}</option>
							{/each}
						</select>
					</label>
					<span class="text-sm text-muted">
						Drag a line. {selection
							? 'It fills the box you selected.'
							: 'It fills the whole picture.'}
					</span>
				{/if}
				{#if tool === 'text'}
					<label class="flex items-center gap-2" {...helpAttrs(HELP.textValue)}>
						Text
						<input
							bind:value={textValue}
							maxlength={TEXT_MAX}
							placeholder="Type here"
							class="w-48 rounded border border-muted/50 bg-bg px-2 py-1.5"
						/>
					</label>
					<label class="flex items-center gap-2" {...helpAttrs(HELP.textScale)}>
						Size
						<select bind:value={textScale} class="rounded border border-muted/50 bg-bg px-2 py-1.5">
							{#each [1, 2, 3] as count (count)}
								<option value={count}>{count}×</option>
							{/each}
						</select>
					</label>
					<span class="text-sm text-muted">Then click where it goes.</span>
				{/if}
				{#if tool === 'select'}
					<ToolButton
						label="Copy"
						shortcut="Ctrl+C"
						help={HELP.copy}
						disabled={!selection}
						onclick={copy}
					>
						<CopyIcon class="size-5" />
					</ToolButton>
					<ToolButton
						label="Cut"
						shortcut="Ctrl+X"
						help={HELP.cut}
						disabled={!selection}
						onclick={cut}
					>
						<ScissorsIcon class="size-5" />
					</ToolButton>
					<ToolButton label="Paste" shortcut="Ctrl+V" help={HELP.paste} onclick={paste}>
						<ClipboardPasteIcon class="size-5" />
					</ToolButton>
					<ToolButton
						label="Delete"
						shortcut="Del"
						help={HELP.remove}
						disabled={!selection}
						onclick={removeSelected}
					>
						<Trash2Icon class="size-5" />
					</ToolButton>
					{#if floating}
						<span class="mx-1 h-6 border-l border-muted/40"></span>
						<ToolButton
							label="Flip piece left-right"
							help={HELP.floatFlip}
							onclick={() => changeFloat((piece) => flipPiece(piece, true))}
						>
							<FlipVerticalIcon class="size-5" />
						</ToolButton>
						<ToolButton
							label="Flip piece up-down"
							help={HELP.floatFlip}
							onclick={() => changeFloat((piece) => flipPiece(piece, false))}
						>
							<FlipHorizontalIcon class="size-5" />
						</ToolButton>
						<ToolButton
							label="Turn piece clockwise"
							help={HELP.floatTurn}
							onclick={() => changeFloat(turnPiece)}
						>
							<RotateCwIcon class="size-5" />
						</ToolButton>
						<ToolButton
							label="Make piece bigger (2×)"
							help={HELP.floatBigger}
							onclick={() => changeFloat(growPiece)}
						>
							<ScalingIcon class="size-5" />
						</ToolButton>
						<ToolButton
							label="Make piece smaller (half)"
							help={HELP.floatSmaller}
							disabled={!shrinkPiece(floating.piece)}
							onclick={() => changeFloat(shrinkPiece)}
						>
							<MinimizeIcon class="size-5" />
						</ToolButton>
						<button
							type="button"
							class="rounded bg-accent px-3 py-1.5 font-semibold text-bg transition hover:opacity-90"
							onclick={applyFloat}
						>
							Put down (Enter)
						</button>
						{#if floatCancels}
							<button
								type="button"
								class="rounded border border-muted/50 px-3 py-1.5 font-semibold transition hover:border-accent"
								onclick={cancelFloat}
							>
								Cancel (Esc)
							</button>
						{/if}
					{/if}
				{/if}
				{#if toolMessage}
					<span class="text-sm text-muted" aria-live="polite">{toolMessage}</span>
				{/if}
			</div>
		{/if}

		<div class="flex min-h-0 flex-1 flex-col md:flex-row">
			{#if !readonly}
				<!-- The tools: a column down the left (a row across the top on a phone) -->
				<div
					class="flex shrink-0 gap-1 overflow-x-auto border-b border-muted/30 p-1 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-r md:border-b-0"
					role="toolbar"
					aria-label="Tools"
				>
					{#each tools as item, index (item.id)}
						{#if index > 0 && tools[index - 1].group !== item.group}
							<span
								class="mx-1 self-stretch border-l border-muted/40 md:mx-0 md:my-1 md:self-auto md:border-t md:border-l-0"
							></span>
						{/if}
						<ToolButton
							label={item.label}
							shortcut={item.key.toUpperCase()}
							help={item.help}
							active={tool === item.id}
							side="right"
							onclick={() => {
								tool = item.id;
								toolMessage = '';
							}}
						>
							<item.icon class="size-5" />
						</ToolButton>
					{/each}
				</div>
			{/if}

			<!-- The picture. It is as big as the picture: the browser makes it bigger with CSS. -->
			<div
				bind:this={area}
				bind:clientWidth={areaWidth}
				bind:clientHeight={areaHeight}
				class="flex min-h-64 min-w-0 flex-1 overflow-auto bg-muted/10 p-4"
				{...helpAttrs(HELP.canvas)}
			>
				<div class="relative m-auto shrink-0" style={checkerboard}>
					<canvas
						bind:this={canvas}
						width={w}
						height={h}
						style:width="{w * zoom}px"
						style:height="{h * zoom}px"
						class="block touch-none [image-rendering:pixelated] {spaceDown
							? 'cursor-grab'
							: readonly
								? 'cursor-default'
								: 'cursor-crosshair'}"
						aria-label="Drawing"
						oncontextmenu={(event) => event.preventDefault()}
						onpointerdown={down}
						onpointermove={move}
						onpointerup={up}
						onpointercancel={up}
						onpointerleave={() => (hover = '')}
					></canvas>
					{#if selection && (tool === 'select' || tool === 'gradient')}
						<div
							class="pointer-events-none absolute border-2 border-dashed border-accent"
							style:left="{selection.x * zoom}px"
							style:top="{selection.y * zoom}px"
							style:width="{selection.w * zoom}px"
							style:height="{selection.h * zoom}px"
						></div>
					{/if}
					{#if showGrid && zoom >= 4}
						<div
							class="pointer-events-none absolute inset-0"
							style:background-image={gridLines}
							style:background-size="{zoom}px {zoom}px"
						></div>
					{/if}
				</div>
			</div>

			<!-- Colours, the whole picture, a real size preview and download -->
			<aside
				class="w-full shrink-0 space-y-5 overflow-y-auto border-t border-muted/30 p-3 md:w-64 md:border-t-0 md:border-l"
			>
				{#if !readonly && tool === 'stamp'}
					<StampGallery
						categories={stampGroups}
						onpick={pickStamp}
						tint={current > 0 ? palette[current - 1] : '#000000'}
						help={HELP.gallery}
						extra={w === 64 && h === 64 ? { label: 'Avatar builder', content: builder } : undefined}
					/>
				{/if}

				<section class="space-y-2" aria-label="Layers">
					<h2 class="text-sm font-bold tracking-wide uppercase">Layers</h2>
					<ol class="space-y-1">
						<!-- The top layer is listed first, like the pile it is -->
						{#each [...layers.keys()].reverse() as index (index)}
							<li
								class="flex items-center gap-1 rounded border-2 pr-1 transition-colors duration-150 {layer ===
								index
									? 'border-accent bg-accent/10'
									: 'border-muted/30'}"
							>
								<button
									type="button"
									class="rounded p-1.5 transition-colors hover:text-accent"
									aria-label="{layers[index].visible ? 'Hide' : 'Show'} {layers[index].name}"
									aria-pressed={layers[index].visible}
									disabled={readonly}
									onclick={() => toggleVisible(index)}
									{...helpAttrs(HELP.layerEye)}
								>
									{#if layers[index].visible}
										<EyeIcon class="size-4" />
									{:else}
										<EyeOffIcon class="size-4 text-muted" />
									{/if}
								</button>
								<button
									type="button"
									class="rounded p-1.5 transition-colors hover:text-accent"
									aria-label="{layers[index].locked ? 'Unlock' : 'Lock'} {layers[index].name}"
									aria-pressed={layers[index].locked}
									disabled={readonly}
									onclick={() => toggleLocked(index)}
									{...helpAttrs(HELP.layerLock)}
								>
									{#if layers[index].locked}
										<LockIcon class="size-4" />
									{:else}
										<LockOpenIcon class="size-4 text-muted" />
									{/if}
								</button>
								<button
									type="button"
									class="min-w-0 flex-1 truncate py-1.5 text-left {layer === index
										? 'font-bold'
										: ''}"
									aria-label="Draw on {layers[index].name}"
									aria-current={layer === index}
									disabled={readonly}
									onclick={() => selectLayer(index)}
									{...helpAttrs(HELP.layerPick)}
								>
									{layers[index].name}
								</button>
							</li>
						{/each}
					</ol>
					{#if !readonly}
						<div class="flex flex-wrap gap-1">
							<ToolButton
								label="Add a layer"
								help={HELP.layerAdd}
								disabled={layers.length >= MAX_LAYERS}
								onclick={addLayer}
							>
								<PlusIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Delete this layer"
								help={HELP.layerDelete}
								disabled={layers.length < 2}
								onclick={deleteLayer}
							>
								<Trash2Icon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Move this layer up"
								help={HELP.layerMove}
								disabled={layer === layers.length - 1}
								onclick={() => moveLayer(1)}
							>
								<ChevronUpIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Move this layer down"
								help={HELP.layerMove}
								disabled={layer === 0}
								onclick={() => moveLayer(-1)}
							>
								<ChevronDownIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Merge down"
								help={HELP.layerMerge}
								disabled={layer === 0}
								onclick={mergeDown}
							>
								<MergeIcon class="size-5" />
							</ToolButton>
						</div>
					{/if}
				</section>

				{#if !readonly}
					<section class="space-y-2" aria-label="Colours">
						<h2 class="text-sm font-bold tracking-wide uppercase">Colours</h2>
						<div class="flex items-center gap-2">
							<!-- The first colour (left button) in front, the second (right button) behind -->
							<div class="relative size-14 shrink-0" {...helpAttrs(HELP.swatches)}>
								<span
									class="absolute right-0 bottom-0 size-9 rounded border-2 border-muted transition-colors duration-200"
									style={secondary === 0
										? checkerboard
										: `background-color: ${palette[secondary - 1]}`}
								></span>
								<span
									class="absolute top-0 left-0 size-9 rounded border-2 border-accent shadow transition-colors duration-200"
									style={current === 0 ? checkerboard : `background-color: ${palette[current - 1]}`}
								></span>
							</div>
							<ToolButton label="Swap colours" shortcut="X" help={HELP.swap} onclick={swapColours}>
								<ArrowLeftRightIcon class="size-5" />
							</ToolButton>
							<ToolButton label="Reset colours" help={HELP.resetColours} onclick={resetColours}>
								<RotateCcwIcon class="size-5" />
							</ToolButton>
						</div>
						<div class="grid grid-cols-8 gap-1">
							<button
								type="button"
								class="aspect-square rounded border-2 transition-transform hover:scale-110 {ring(
									0
								)}"
								style={checkerboard}
								aria-label="See through"
								aria-pressed={current === 0}
								onclick={() => (current = 0)}
								oncontextmenu={(event) => {
									event.preventDefault();
									secondary = 0;
								}}
								{...helpAttrs(HELP.colour)}
							></button>
							{#each palette as colour, index (index)}
								<button
									type="button"
									class="aspect-square rounded border-2 transition-transform hover:scale-110 {ring(
										index + 1
									)}"
									style:background-color={colour}
									aria-label="Colour {index + 1}: {colour}"
									aria-pressed={current === index + 1}
									onclick={() => (current = index + 1)}
									oncontextmenu={(event) => {
										event.preventDefault();
										secondary = index + 1;
									}}
									{...helpAttrs(HELP.colour)}
								></button>
							{/each}
							{#if palette.length < MAX_COLOURS}
								<button
									type="button"
									class="flex aspect-square items-center justify-center rounded border border-muted/50 hover:border-accent"
									aria-label="Add a colour"
									onclick={addColour}
									{...helpAttrs(HELP.addColour)}
								>
									<PlusIcon class="size-4" />
								</button>
							{/if}
						</div>
						{#if current > 0}
							<label class="flex items-center gap-2" {...helpAttrs(HELP.change)}>
								Change this colour
								<input
									type="color"
									value={palette[current - 1]}
									oninput={(event) => changeColour(event.currentTarget.value)}
								/>
							</label>
						{/if}
						<select
							aria-label="Ready-made colours"
							class="w-full rounded border border-muted/50 bg-bg px-2 py-1.5"
							onchange={(event) => {
								usePreset(event.currentTarget.value);
								event.currentTarget.value = '';
							}}
							{...helpAttrs(HELP.presets)}
						>
							<option value="">Ready-made colours…</option>
							{#each PALETTE_PRESETS as item (item.id)}
								<option value={item.id}>{item.label}</option>
							{/each}
						</select>
					</section>

					<section class="space-y-2" aria-label="Whole picture">
						<h2 class="text-sm font-bold tracking-wide uppercase">Whole picture</h2>
						<div class="flex flex-wrap gap-1">
							<ToolButton
								label="Flip left-right"
								help={HELP.flipAcross}
								onclick={() => transform((from) => flipAcross(from, w, h))}
							>
								<FlipVerticalIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Flip up-down"
								help={HELP.flipDown}
								onclick={() => transform((from) => flipDown(from, w, h))}
							>
								<FlipHorizontalIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Turn clockwise"
								help={HELP.turn}
								onclick={() => transform((from) => turnClockwise(from, w))}
							>
								<RotateCwIcon class="size-5" />
							</ToolButton>
						</div>
						<div class="flex flex-wrap gap-1">
							<ToolButton
								label="Move left"
								help={HELP.slide}
								onclick={() => transform((from) => slide(from, w, h, -1, 0))}
							>
								<ArrowLeftIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Move up"
								help={HELP.slide}
								onclick={() => transform((from) => slide(from, w, h, 0, -1))}
							>
								<ArrowUpIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Move down"
								help={HELP.slide}
								onclick={() => transform((from) => slide(from, w, h, 0, 1))}
							>
								<ArrowDownIcon class="size-5" />
							</ToolButton>
							<ToolButton
								label="Move right"
								help={HELP.slide}
								onclick={() => transform((from) => slide(from, w, h, 1, 0))}
							>
								<ArrowRightIcon class="size-5" />
							</ToolButton>
						</div>
					</section>
				{/if}

				{#if !readonly}
					<section class="space-y-2" aria-label="Import">
						<h2 class="text-sm font-bold tracking-wide uppercase">Import PNG</h2>
						<input
							bind:this={importInput}
							type="file"
							accept="image/png"
							class="sr-only"
							aria-label="Choose a PNG picture"
							onchange={(event) => {
								void importPng(event.currentTarget.files?.[0]);
								event.currentTarget.value = '';
							}}
						/>
						<button
							type="button"
							class="flex w-full items-center justify-center gap-2 rounded border border-muted/50 px-2 py-1.5 font-semibold hover:border-accent"
							onclick={() => importInput?.click()}
							{...helpAttrs(HELP.import)}
						>
							<UploadIcon class="size-4" /> Pick a PNG
						</button>
						{#if importMessage}
							<p class="text-sm text-muted" aria-live="polite">{importMessage}</p>
						{/if}
					</section>
				{/if}

				<section class="space-y-2" aria-label="Real size" {...helpAttrs(HELP.preview)}>
					<h2 class="text-sm font-bold tracking-wide uppercase">Real size</h2>
					<div class="inline-block" style={checkerboard}>
						<canvas
							bind:this={preview}
							width={w}
							height={h}
							class="block [image-rendering:pixelated]"
							aria-label="Preview at real size"
						></canvas>
					</div>
				</section>

				<section class="space-y-2" aria-label="Download">
					<h2 class="text-sm font-bold tracking-wide uppercase">Download PNG</h2>
					<div class="flex gap-2" {...helpAttrs(HELP.download)}>
						<select
							id="scale"
							bind:value={scale}
							aria-label="Size"
							class="min-w-0 flex-1 rounded border border-muted/50 bg-bg px-2 py-1.5"
						>
							{#each [1, 4, 8, 16] as option (option)}
								<option value={option}>{option}× ({w * option} × {h * option})</option>
							{/each}
						</select>
						<ToolButton label="Download" help={HELP.download} onclick={download}>
							<DownloadIcon class="size-5" />
						</ToolButton>
					</div>
				</section>

				<details class="text-sm">
					<summary class="cursor-pointer font-semibold">Keys</summary>
					<p class="mt-1 text-muted">{keysHelp}</p>
				</details>
			</aside>
		</div>

		<!-- The frames: a small picture of each, and what can be done with them -->
		<div
			class="flex items-center gap-2 overflow-x-auto border-t border-muted/30 px-2 py-1"
			role="group"
			aria-label="Frames"
		>
			<ToolButton
				label={playing ? 'Stop' : 'Play'}
				help={HELP.framePlay}
				active={playing}
				side="top"
				onclick={togglePlay}
			>
				{#if playing}
					<PauseIcon class="size-5" />
				{:else}
					<PlayIcon class="size-5" />
				{/if}
			</ToolButton>
			<ol class="flex items-center gap-1" aria-label="Frames">
				{#each frameIndexes as index (index)}
					<li>
						<button
							type="button"
							class="relative block border-2 {(playing ? playAt : frame) === index
								? 'border-accent'
								: 'border-muted/40 hover:border-accent'}"
							aria-label="Frame {index + 1} of {frameCount}"
							aria-current={frame === index}
							onclick={() => gotoFrame(index)}
							{...helpAttrs(HELP.frame)}
						>
							<FrameThumb
								pixels={thumbPixels(index, structure)}
								{w}
								{h}
								{palette}
								stamp={index === frame ? `${version}-${structure}` : structure}
							/>
							<span
								class="absolute right-0 bottom-0 bg-bg/80 px-1 text-xs leading-tight tabular-nums"
							>
								{index + 1}
							</span>
						</button>
					</li>
				{/each}
			</ol>
			{#if !readonly}
				<ToolButton
					label="Add a frame"
					help={HELP.frameAdd}
					disabled={frameCount >= MAX_FRAMES}
					side="top"
					onclick={() => addFrame(false)}
				>
					<PlusIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Copy this frame"
					help={HELP.frameCopy}
					disabled={frameCount >= MAX_FRAMES}
					side="top"
					onclick={() => addFrame(true)}
				>
					<CopyPlusIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Delete this frame"
					help={HELP.frameDelete}
					disabled={frameCount < 2}
					side="top"
					onclick={deleteFrame}
				>
					<Trash2Icon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Move this frame earlier"
					help={HELP.frameMove}
					disabled={frame === 0}
					side="top"
					onclick={() => moveFrame(-1)}
				>
					<ArrowLeftIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Move this frame later"
					help={HELP.frameMove}
					disabled={frame === frameCount - 1}
					side="top"
					onclick={() => moveFrame(1)}
				>
					<ArrowRightIcon class="size-5" />
				</ToolButton>
				<label
					class="flex items-center gap-1 text-sm whitespace-nowrap"
					{...helpAttrs(HELP.frameTime)}
				>
					Time
					<input
						type="number"
						min={MIN_MS}
						max={MAX_MS}
						step="10"
						value={frameMs[frame]}
						class="w-20 rounded border border-muted/50 bg-bg px-2 py-1"
						onchange={(event) => {
							setTime(event.currentTarget.valueAsNumber);
							// Show the time that was kept (it may have been rounded into range)
							event.currentTarget.value = String(frameMs[frame]);
						}}
					/>
					ms
				</label>
				<ToolButton
					label="Onion skin"
					help={HELP.onion}
					active={onion}
					side="top"
					onclick={() => (onion = !onion)}
				>
					<LayersIcon class="size-5" />
				</ToolButton>
			{/if}
		</div>

		<!-- The bar along the bottom: what the pointer is on (or help), undo, zoom, and Save -->
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-muted/30 px-2 py-1">
			<p
				class="min-w-48 flex-1 text-sm {help.on ? 'font-semibold' : 'text-muted'}"
				aria-live="polite"
			>
				{#if help.on}
					{help.text || 'Help is on. Point at anything to see what it does.'}
				{:else}
					{w} × {h} pixels{hover ? ` · square ${hover}` : ''}
				{/if}
			</p>
			{#if !readonly}
				<ToolButton
					label="Undo"
					shortcut="Ctrl+Z"
					help={HELP.undo}
					disabled={!canUndo}
					side="top"
					onclick={undo}
				>
					<Undo2Icon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Redo"
					shortcut="Ctrl+Y"
					help={HELP.redo}
					disabled={!canRedo}
					side="top"
					onclick={redo}
				>
					<Redo2Icon class="size-5" />
				</ToolButton>
			{/if}
			<ToolButton
				label="Zoom out"
				help={HELP.zoomOut}
				disabled={zoom === zooms[0]}
				side="top"
				onclick={() => zoomBy(-1)}
			>
				<ZoomOutIcon class="size-5" />
			</ToolButton>
			<span class="w-10 text-center text-sm tabular-nums" aria-label="Zoom">{zoom}×</span>
			<ToolButton
				label="Zoom in"
				help={HELP.zoomIn}
				disabled={zoom === zooms[zooms.length - 1]}
				side="top"
				onclick={() => zoomBy(1)}
			>
				<ZoomInIcon class="size-5" />
			</ToolButton>
			<ToolButton label="Fit to screen" help={HELP.fit} side="top" onclick={fit}>
				<MaximizeIcon class="size-5" />
			</ToolButton>
			<ToolButton
				label="Grid"
				help={HELP.grid}
				active={showGrid}
				side="top"
				onclick={() => (showGrid = !showGrid)}
			>
				<Grid3x3Icon class="size-5" />
			</ToolButton>
			<ToolButton
				label={focus.on ? 'Leave full screen' : 'Full screen'}
				shortcut="Esc to leave"
				help={HELP.fullscreen}
				active={focus.on}
				side="top"
				onclick={() => (fullscreen.supported ? fullscreen.toggle() : focus.toggle())}
			>
				{#if focus.on}
					<ShrinkIcon class="size-5" />
				{:else}
					<ExpandIcon class="size-5" />
				{/if}
			</ToolButton>
			<ToolButton
				label="Help"
				help={HELP.help}
				active={help.on}
				side="top"
				onclick={() => help.setOn(!help.on)}
			>
				<CircleHelpIcon class="size-5" />
			</ToolButton>
			{#if canAvatar}
				<SaveAsAvatar {dirty} />
			{/if}
			{#if readonly}
				<span class="text-muted">Read only</span>
			{:else}
				<span class="flex items-center gap-2" {...helpAttrs(HELP.save)}>
					<SaveButton
						bind:this={saver}
						value={serialized}
						{dirty}
						onsaved={(value: string) => {
							saved = value;
						}}
					/>
				</span>
			{/if}
		</div>
	</div>
</Tooltip.Provider>
