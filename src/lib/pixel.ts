// A pixel art picture, and the small pieces of drawing maths the editor needs. No browser or server
// code in here, so it can be used (and tested) anywhere.
//
// How a picture is stored in a project: its size, a palette of colours, and a list of frames. Each
// frame has one number for each pixel and how long to show it. The number is 0 for "see through",
// or 1 and up for a colour in the palette (1 is the first colour). The numbers are packed into one
// piece of text. A 64 x 64 frame is about 5 KB. A still picture has one frame; more frames are for
// animation (the editor will get a timeline later).

export const PIXEL_SIZES = [16, 32, 64, 128] as const;
export const MAX_COLOURS = 32;
export const DEFAULT_SIZE = 64;
export const MAX_FRAMES = 24;
export const MAX_LAYERS = 5;
export const DEFAULT_FRAME_MS = 100;

export type PixelFrame = {
	// One byte for each pixel, row by row, packed as base64 text. With layers this is all the
	// visible layers put together (the flat picture), which is what avatars and GIFs use.
	pixels: string;
	// How long to show this frame, in milliseconds
	ms: number;
	// Only when the picture has more than one layer: the pixels of each layer (bottom first) in
	// this frame, each packed with `packRle`
	cels?: string[];
};

// A layer is a see through sheet of the picture. Layers are the same in every frame.
export type PixelLayer = { name: string; visible: boolean; locked: boolean };

export type PixelData = {
	w: number;
	h: number;
	// Colours as '#rrggbb'. The pixel number 1 means palette[0], and so on.
	palette: string[];
	// Only when there is more than one layer, bottom first
	layers?: PixelLayer[];
	frames: PixelFrame[];
};

// The colours a new picture starts with (it can change them, and add more up to 32)
export const DEFAULT_PALETTE = [
	'#000000',
	'#ffffff',
	'#7f7f7f',
	'#c3c3c3',
	'#e02020',
	'#f08a24',
	'#f5d90a',
	'#3cb44b',
	'#116530',
	'#2fd5d5',
	'#2f6fe0',
	'#142a7a',
	'#8a3fd1',
	'#f06cb4',
	'#8a5a2b',
	'#f2c9a0'
];

// Ready-made sets of 16 colours. Choosing one replaces the first 16 colours of the palette (any
// colours after those are kept).
export const PALETTE_PRESETS = [
	{ id: 'retro', label: 'Retro', colours: DEFAULT_PALETTE },
	{
		id: 'pastel',
		label: 'Pastel',
		colours: [
			'#ffffff',
			'#f2f2f7',
			'#d9d9e3',
			'#a9a9b8',
			'#ffb3ba',
			'#ffdfba',
			'#ffffba',
			'#baffc9',
			'#bae1ff',
			'#c9bfff',
			'#f0b8ff',
			'#ffc9de',
			'#b5ead7',
			'#e2f0cb',
			'#ffdac1',
			'#8a8aa0'
		]
	},
	{
		id: 'earth',
		label: 'Earth tones',
		colours: [
			'#1f1a14',
			'#3b2f23',
			'#5c4630',
			'#8a6a43',
			'#b58b55',
			'#d9b98a',
			'#efe0c0',
			'#6b7a3a',
			'#4a5a2a',
			'#8f9a5b',
			'#a9552e',
			'#7a3a1e',
			'#c9a227',
			'#5b7f8a',
			'#3a5560',
			'#e8ddd0'
		]
	},
	{
		id: 'grey',
		label: 'Greyscale',
		colours: [
			'#000000',
			'#111111',
			'#222222',
			'#333333',
			'#444444',
			'#555555',
			'#666666',
			'#777777',
			'#888888',
			'#999999',
			'#aaaaaa',
			'#bbbbbb',
			'#cccccc',
			'#dddddd',
			'#eeeeee',
			'#ffffff'
		]
	}
] as const;

// A size that is allowed, or the default. Form boxes arrive as text, so this takes text.
export function sizeFrom(value: string): number {
	const size = Number(value);
	return PIXEL_SIZES.some((allowed) => allowed === size) ? size : DEFAULT_SIZE;
}

// ---- packing the pixel numbers into text and back ----

export function packPixels(bytes: Uint8Array): string {
	let binary = '';
	// In pieces, because a very long list can't be passed to String.fromCharCode in one go
	for (let start = 0; start < bytes.length; start += 8192) {
		binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
	}
	return btoa(binary);
}

export function unpackPixels(text: string): Uint8Array | undefined {
	try {
		const binary = atob(text);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch {
		// Not valid base64
		return undefined;
	}
}

// ---- layers ----

// Run length packing, for the layers: most of a layer is empty or flat colour, so it is stored as
// pairs of (colour, how many in a row), packed as base64 text. A 64 × 64 empty layer is about 50
// characters.
export function packRle(bytes: Uint8Array): string {
	const out: number[] = [];
	let at = 0;
	while (at < bytes.length) {
		const value = bytes[at];
		let run = 1;
		while (at + run < bytes.length && bytes[at + run] === value && run < 255) run += 1;
		out.push(value, run);
		at += run;
	}
	return packPixels(Uint8Array.from(out));
}

// Undoes `packRle`. Undefined if the text is damaged or isn't exactly `length` pixels.
export function unpackRle(text: string, length: number): Uint8Array | undefined {
	const pairs = unpackPixels(text);
	if (!pairs || pairs.length % 2 !== 0) return undefined;
	const out = new Uint8Array(length);
	let at = 0;
	for (let index = 0; index < pairs.length; index += 2) {
		const run = pairs[index + 1];
		if (run === 0 || at + run > length) return undefined;
		out.fill(pairs[index], at, at + run);
		at += run;
	}
	return at === length ? out : undefined;
}

// Puts layers together into one flat picture: bottom first, so a layer covers the ones below it
// wherever it isn't see through. Layers that are hidden are left out.
export function flattenLayers(cels: Uint8Array[], visible: boolean[]): Uint8Array {
	const out = new Uint8Array(cels[0]?.length ?? 0);
	cels.forEach((cel, layer) => {
		if (!visible[layer]) return;
		for (let index = 0; index < cel.length; index += 1) {
			if (cel[index] !== 0) out[index] = cel[index];
		}
	});
	return out;
}

// An empty (see through) picture, square, with the starting colours
export function blankPixel(size: number): PixelData {
	return {
		w: size,
		h: size,
		palette: [...DEFAULT_PALETTE],
		frames: [{ pixels: packPixels(new Uint8Array(size * size)), ms: DEFAULT_FRAME_MS }]
	};
}

const COLOUR = /^#[0-9a-f]{6}$/i;

// Checks something that claims to be a picture. Returns it tidied, or undefined if anything is
// wrong. Used before saving, and when loading, so a damaged picture can never get through.
export function parsePixel(value: unknown): PixelData | undefined {
	if (typeof value !== 'object' || value === null) return undefined;
	const { w, h, palette, pixels, frames, layers } = value as Record<string, unknown>;
	const max = PIXEL_SIZES[PIXEL_SIZES.length - 1];
	if (!Number.isInteger(w) || !Number.isInteger(h)) return undefined;
	const width = w as number;
	const height = h as number;
	if (width < 1 || height < 1 || width > max || height > max) return undefined;
	if (!Array.isArray(palette) || palette.length > MAX_COLOURS) return undefined;
	const colours: string[] = [];
	for (const colour of palette as unknown[]) {
		if (typeof colour !== 'string' || !COLOUR.test(colour)) return undefined;
		colours.push(colour.toLowerCase());
	}
	// Pictures saved before frames existed have one `pixels` text: they become a single frame
	const list: unknown[] = Array.isArray(frames) ? (frames as unknown[]) : [{ pixels }];
	if (list.length < 1 || list.length > MAX_FRAMES) return undefined;
	// Layers (only there when there is more than one)
	let tidyLayers: PixelLayer[] | undefined;
	if (layers !== undefined) {
		if (!Array.isArray(layers) || layers.length < 2 || layers.length > MAX_LAYERS) return undefined;
		tidyLayers = [];
		for (const item of layers as unknown[]) {
			if (typeof item !== 'object' || item === null) return undefined;
			const { name, visible, locked } = item as Record<string, unknown>;
			if (typeof name !== 'string' || typeof visible !== 'boolean' || typeof locked !== 'boolean')
				return undefined;
			tidyLayers.push({ name: name.trim().slice(0, 20) || 'Layer', visible, locked });
		}
	}
	const tidy: PixelFrame[] = [];
	for (const item of list) {
		if (typeof item !== 'object' || item === null) return undefined;
		const { pixels: text, ms, cels } = item as Record<string, unknown>;
		const time = ms === undefined ? DEFAULT_FRAME_MS : ms;
		if (!Number.isInteger(time) || (time as number) < 20 || (time as number) > 5000)
			return undefined;
		if (tidyLayers) {
			// With layers, the flat picture is worked out from them, so the two always agree
			if (!Array.isArray(cels) || cels.length !== tidyLayers.length) return undefined;
			const unpacked: Uint8Array[] = [];
			for (const cel of cels as unknown[]) {
				if (typeof cel !== 'string') return undefined;
				const bytes = unpackRle(cel, width * height);
				if (!bytes || bytes.some((pixel) => pixel > colours.length)) return undefined;
				unpacked.push(bytes);
			}
			const flat = flattenLayers(
				unpacked,
				tidyLayers.map((layer) => layer.visible)
			);
			tidy.push({ pixels: packPixels(flat), ms: time as number, cels: cels as string[] });
			continue;
		}
		if (typeof text !== 'string') return undefined;
		const bytes = unpackPixels(text);
		if (!bytes || bytes.length !== width * height) return undefined;
		// Every pixel number must be 0 (see through) or a colour that exists
		if (bytes.some((pixel) => pixel > colours.length)) return undefined;
		tidy.push({ pixels: text, ms: time as number });
	}
	return tidyLayers
		? { w: width, h: height, palette: colours, layers: tidyLayers, frames: tidy }
		: { w: width, h: height, palette: colours, frames: tidy };
}

// ---- drawing ----

export type Cell = [number, number];

// The cells on a straight line between two cells (Bresenham's line algorithm)
export function lineCells([x0, y0]: Cell, [x1, y1]: Cell): Cell[] {
	const cells: Cell[] = [];
	const dx = Math.abs(x1 - x0);
	const dy = -Math.abs(y1 - y0);
	const stepX = x0 < x1 ? 1 : -1;
	const stepY = y0 < y1 ? 1 : -1;
	let error = dx + dy;
	let x = x0;
	let y = y0;
	for (;;) {
		cells.push([x, y]);
		if (x === x1 && y === y1) return cells;
		const doubled = 2 * error;
		if (doubled >= dy) {
			error += dy;
			x += stepX;
		}
		if (doubled <= dx) {
			error += dx;
			y += stepY;
		}
	}
}

// The cells of a rectangle between two corners: just the edge, or filled in
export function rectCells([x0, y0]: Cell, [x1, y1]: Cell, filled: boolean): Cell[] {
	const cells: Cell[] = [];
	const left = Math.min(x0, x1);
	const right = Math.max(x0, x1);
	const top = Math.min(y0, y1);
	const bottom = Math.max(y0, y1);
	for (let y = top; y <= bottom; y += 1) {
		for (let x = left; x <= right; x += 1) {
			if (filled || x === left || x === right || y === top || y === bottom) cells.push([x, y]);
		}
	}
	return cells;
}

// Paint bucket: changes the cell and every cell joined to it (up, down, left, right) that has the
// same number, to `value`. Changes `pixels` in place.
export function floodFill(
	pixels: Uint8Array,
	w: number,
	h: number,
	[startX, startY]: Cell,
	value: number
): void {
	const target = pixels[startY * w + startX];
	if (target === value) return;
	const stack: number[] = [startY * w + startX];
	while (stack.length > 0) {
		const index = stack.pop() as number;
		if (pixels[index] !== target) continue;
		pixels[index] = value;
		const x = index % w;
		const y = Math.floor(index / w);
		if (x > 0) stack.push(index - 1);
		if (x < w - 1) stack.push(index + 1);
		if (y > 0) stack.push(index - w);
		if (y < h - 1) stack.push(index + w);
	}
}

// ---- shapes ----

export type ShapeKind = 'ellipse' | 'triangle' | 'diamond' | 'hexagon' | 'star' | 'heart';

export const SHAPES: { id: ShapeKind; label: string }[] = [
	{ id: 'ellipse', label: 'Circle / oval' },
	{ id: 'triangle', label: 'Triangle' },
	{ id: 'diamond', label: 'Diamond' },
	{ id: 'hexagon', label: 'Hexagon' },
	{ id: 'star', label: 'Star' },
	{ id: 'heart', label: 'Heart' }
];

type Point = [number, number];

// Is a point inside a polygon? Draw a line to the right and count the edges it crosses: an odd
// number means inside.
function insidePolygon(x: number, y: number, polygon: Point[]): boolean {
	let inside = false;
	for (let a = 0, b = polygon.length - 1; a < polygon.length; b = a, a += 1) {
		const [ax, ay] = polygon[a];
		const [bx, by] = polygon[b];
		if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
	}
	return inside;
}

// Shapes are described on a square from 0 to 1, then stretched to fit the box that is dragged.
const TRIANGLE: Point[] = [
	[0.5, 0],
	[1, 1],
	[0, 1]
];
const HEXAGON: Point[] = [
	[0.25, 0],
	[0.75, 0],
	[1, 0.5],
	[0.75, 1],
	[0.25, 1],
	[0, 0.5]
];

// A five pointed star with one point up: ten corners, alternately far from and near the middle,
// then moved and stretched so it exactly fills the square
const STAR: Point[] = (() => {
	const raw: Point[] = [];
	for (let corner = 0; corner < 10; corner += 1) {
		const angle = -Math.PI / 2 + (corner * Math.PI) / 5;
		const radius = corner % 2 === 0 ? 1 : 0.4;
		raw.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
	}
	const xs = raw.map(([x]) => x);
	const ys = raw.map(([, y]) => y);
	const left = Math.min(...xs);
	const top = Math.min(...ys);
	const width = Math.max(...xs) - left;
	const height = Math.max(...ys) - top;
	return raw.map(([x, y]): Point => [(x - left) / width, (y - top) / height]);
})();

// Is the point (u, v), each from 0 to 1 across the box, inside the shape?
function insideShape(kind: ShapeKind, u: number, v: number): boolean {
	switch (kind) {
		case 'ellipse':
			return ((u - 0.5) / 0.5) ** 2 + ((v - 0.5) / 0.5) ** 2 <= 1;
		case 'triangle':
			return insidePolygon(u, v, TRIANGLE);
		case 'diamond':
			return Math.abs(u - 0.5) + Math.abs(v - 0.5) <= 0.5;
		case 'hexagon':
			return insidePolygon(u, v, HEXAGON);
		case 'star':
			return insidePolygon(u, v, STAR);
		case 'heart': {
			// The classic heart curve, moved and scaled to fill the box
			const x = (u - 0.5) * 2.3;
			const y = 1.25 - v * 2.25;
			return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
		}
	}
}

// The cells of a shape that fits the box between two corners: filled in, or just the edge
export function shapeCells(kind: ShapeKind, a: Cell, b: Cell, filled: boolean): Cell[] {
	const left = Math.min(a[0], b[0]);
	const right = Math.max(a[0], b[0]);
	const top = Math.min(a[1], b[1]);
	const bottom = Math.max(a[1], b[1]);
	const width = right - left + 1;
	const height = bottom - top + 1;
	const inside = new Set<number>();
	for (let y = top; y <= bottom; y += 1) {
		for (let x = left; x <= right; x += 1) {
			if (insideShape(kind, (x - left + 0.5) / width, (y - top + 0.5) / height)) {
				inside.add(y * 1000 + x);
			}
		}
	}
	// A box too small to hold the shape: use the box
	if (inside.size === 0) return rectCells(a, b, filled);
	const cells: Cell[] = [];
	for (const key of inside) {
		const x = key % 1000;
		const y = Math.floor(key / 1000);
		// The edge is every cell that has a neighbour (up, down, left, right) outside the shape
		const edge =
			!inside.has(key - 1) ||
			!inside.has(key + 1) ||
			!inside.has(key - 1000) ||
			!inside.has(key + 1000);
		if (filled || edge) cells.push([x, y]);
	}
	return cells;
}

// ---- changing the whole picture ----

export function flipAcross(pixels: Uint8Array, w: number, h: number): Uint8Array {
	const out = new Uint8Array(pixels.length);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) out[y * w + (w - 1 - x)] = pixels[y * w + x];
	}
	return out;
}

export function flipDown(pixels: Uint8Array, w: number, h: number): Uint8Array {
	const out = new Uint8Array(pixels.length);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) out[(h - 1 - y) * w + x] = pixels[y * w + x];
	}
	return out;
}

// A quarter turn clockwise. Pictures are always square, so the size stays the same.
export function turnClockwise(pixels: Uint8Array, size: number): Uint8Array {
	const out = new Uint8Array(pixels.length);
	for (let y = 0; y < size; y += 1) {
		for (let x = 0; x < size; x += 1) out[x * size + (size - 1 - y)] = pixels[y * size + x];
	}
	return out;
}

// Slides the picture. What slides off one edge is lost, and the opposite edge becomes see through.
export function slide(
	pixels: Uint8Array,
	w: number,
	h: number,
	dx: number,
	dy: number
): Uint8Array {
	const out = new Uint8Array(pixels.length);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) {
			const toX = x + dx;
			const toY = y + dy;
			if (toX >= 0 && toX < w && toY >= 0 && toY < h) out[toY * w + toX] = pixels[y * w + x];
		}
	}
	return out;
}

// ---- pieces of a picture (select, copy and paste) ----

export type Piece = { w: number; h: number; cells: Uint8Array };

// A box inside the picture: its left and top cell, and its width and height
export type Box = { x: number; y: number; w: number; h: number };

// The box between two cells, whichever corners they are
export function boxBetween(a: Cell, b: Cell): Box {
	const x = Math.min(a[0], b[0]);
	const y = Math.min(a[1], b[1]);
	return { x, y, w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1 };
}

export function copyBox(pixels: Uint8Array, w: number, box: Box): Piece {
	const cells = new Uint8Array(box.w * box.h);
	for (let y = 0; y < box.h; y += 1) {
		for (let x = 0; x < box.w; x += 1) cells[y * box.w + x] = pixels[(box.y + y) * w + box.x + x];
	}
	return { w: box.w, h: box.h, cells };
}

// Makes every cell in the box see through. Changes `pixels` in place.
export function clearBox(pixels: Uint8Array, w: number, box: Box): void {
	for (let y = 0; y < box.h; y += 1) {
		for (let x = 0; x < box.w; x += 1) pixels[(box.y + y) * w + box.x + x] = 0;
	}
}

// Puts a piece onto the picture with its top left corner at (left, top). See through cells in the
// piece leave the picture as it was, and anything outside the picture is ignored. Changes `pixels`
// in place.
export function putPiece(
	pixels: Uint8Array,
	w: number,
	h: number,
	piece: Piece,
	left: number,
	top: number
): void {
	for (let y = 0; y < piece.h; y += 1) {
		for (let x = 0; x < piece.w; x += 1) {
			const value = piece.cells[y * piece.w + x];
			const toX = left + x;
			const toY = top + y;
			if (value !== 0 && toX >= 0 && toX < w && toY >= 0 && toY < h) pixels[toY * w + toX] = value;
		}
	}
}

// ---- stamps ----
// Small pictures to place with one click. Each `#` is painted in the colour being used; every other
// character is left alone.

export const STAMPS: { id: string; label: string; rows: string[] }[] = [
	{
		id: 'star',
		label: 'Star',
		rows: ['...#...', '...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.']
	},
	{
		id: 'heart',
		label: 'Heart',
		rows: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...']
	},
	{
		id: 'smiley',
		label: 'Smiley',
		rows: ['..###..', '.#####.', '##.#.##', '#######', '#.###.#', '.#...#.', '..###..']
	},
	{
		id: 'flower',
		label: 'Flower',
		rows: ['.##.##.', '#######', '#######', '.##.##.', '...#...', '...#...', '...#...']
	},
	{
		id: 'moon',
		label: 'Moon',
		rows: ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..']
	},
	{
		id: 'sparkle',
		label: 'Sparkle',
		rows: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...']
	}
];

// The cells of a stamp placed with its middle on (cx, cy)
export function stampCells(rows: string[], [cx, cy]: Cell): Cell[] {
	const cells: Cell[] = [];
	const left = cx - Math.floor(rows[0].length / 2);
	const top = cy - Math.floor(rows.length / 2);
	rows.forEach((row, y) => {
		[...row].forEach((mark, x) => {
			if (mark === '#') cells.push([left + x, top + y]);
		});
	});
	return cells;
}

// Turns the pixels of a PNG (red, green, blue, alpha for each pixel) into a piece that can be put
// on a picture. It is for the Import button, and it works on the colours only: the file itself is
// never kept. Colours the picture already has are reused; new ones are added to the palette, as
// long as the palette stays at MAX_COLOURS or fewer. A pixel must be fully see through or fully
// solid: half see through pixels (soft edges) are refused, so what goes on the picture is real
// pixel art. Returns the piece and the new palette, or the reason it was refused.
export function pieceFromRgba(
	rgba: ArrayLike<number>,
	width: number,
	height: number,
	palette: string[]
): { piece: Piece; palette: string[] } | { error: string } {
	const colours = [...palette];
	const cells = new Uint8Array(width * height);
	const hex = (value: number): string => value.toString(16).padStart(2, '0');
	for (let index = 0; index < width * height; index += 1) {
		const alpha = rgba[index * 4 + 3];
		if (alpha === 0) continue;
		if (alpha !== 255) {
			return {
				error: 'This picture has soft, half see through edges. Use a picture with sharp pixels.'
			};
		}
		const colour = `#${hex(rgba[index * 4])}${hex(rgba[index * 4 + 1])}${hex(rgba[index * 4 + 2])}`;
		let at = colours.indexOf(colour);
		if (at < 0) {
			if (colours.length >= MAX_COLOURS) {
				return {
					error: `This picture needs more than ${MAX_COLOURS} colours, which is the most a picture can have.`
				};
			}
			colours.push(colour);
			at = colours.length - 1;
		}
		cells[index] = at + 1;
	}
	return { piece: { w: width, h: height, cells }, palette: colours };
}

// ---- spray can and gradient ----

// Ordered dithering: a 4 x 4 pattern of thresholds. Where the gradient is part way between two
// colours, each cell uses the number in the pattern to choose one colour or the other, which makes
// a steady, even pattern with no randomness.
const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5]
];

// Which colour number a cell gets in a gradient from `from` to `to`, using the colours in `stops`
// in order (the first is the start, the last the end). `from` and `to` are cells.
export function gradientValue(stops: number[], from: Cell, to: Cell, [x, y]: Cell): number {
	if (stops.length === 1) return stops[0];
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const length = dx * dx + dy * dy;
	// How far along the line this cell is, from 0 (at the start) to 1 (at the end)
	const along = length === 0 ? 0 : ((x - from[0]) * dx + (y - from[1]) * dy) / length;
	const position = Math.min(1, Math.max(0, along)) * (stops.length - 1);
	const index = Math.min(stops.length - 2, Math.floor(position));
	const part = position - index;
	const threshold = (BAYER[y & 3][x & 3] + 0.5) / 16;
	return part > threshold ? stops[index + 1] : stops[index];
}

// The colours between two palette colours, as palette numbers: the first, the ones in the palette
// that are nearest to evenly spaced mixes, and the last. Colours already in the palette only, so a
// gradient never uses up the palette. Mixing needs two real colours, so with see through at either
// end the gradient is just those two.
export function gradientStops(
	palette: string[],
	first: number,
	last: number,
	steps: number
): number[] {
	if (first === last) return [first];
	if (first === 0 || last === 0 || steps <= 2) return [first, last];
	const a = hexToRgb(palette[first - 1]);
	const b = hexToRgb(palette[last - 1]);
	const stops = [first];
	for (let step = 1; step < steps - 1; step += 1) {
		const mix = a.map((value, i) => value + ((b[i] - value) * step) / (steps - 1));
		let best = 0;
		let bestDistance = Infinity;
		palette.forEach((colour, index) => {
			const rgb = hexToRgb(colour);
			const distance = rgb.reduce((sum, value, i) => sum + (value - mix[i]) ** 2, 0);
			if (distance < bestDistance) {
				bestDistance = distance;
				best = index + 1;
			}
		});
		if (stops[stops.length - 1] !== best && best !== last) stops.push(best);
	}
	stops.push(last);
	return stops;
}

export function hexToRgb(colour: string): [number, number, number] {
	return [
		parseInt(colour.slice(1, 3), 16),
		parseInt(colour.slice(3, 5), 16),
		parseInt(colour.slice(5, 7), 16)
	];
}

// The cells a spray can might hit in one puff: each cell inside the circle round `centre` is hit
// with a chance of `density` (0 to 1). `random` gives numbers from 0 up to 1; it is passed in so
// tests can control it.
export function sprayCells(
	[cx, cy]: Cell,
	radius: number,
	density: number,
	random: () => number
): Cell[] {
	const cells: Cell[] = [];
	for (let y = -radius; y <= radius; y += 1) {
		for (let x = -radius; x <= radius; x += 1) {
			if (x * x + y * y <= radius * radius + radius && random() < density) {
				cells.push([cx + x, cy + y]);
			}
		}
	}
	return cells;
}

// ---- changing a piece (stamps and pasted pieces can be flipped, turned and resized) ----

export function flipPiece(piece: Piece, across: boolean): Piece {
	const cells = new Uint8Array(piece.cells.length);
	for (let y = 0; y < piece.h; y += 1) {
		for (let x = 0; x < piece.w; x += 1) {
			const toX = across ? piece.w - 1 - x : x;
			const toY = across ? y : piece.h - 1 - y;
			cells[toY * piece.w + toX] = piece.cells[y * piece.w + x];
		}
	}
	return { w: piece.w, h: piece.h, cells };
}

// A quarter turn clockwise: a piece that was wide becomes tall
export function turnPiece(piece: Piece): Piece {
	const cells = new Uint8Array(piece.cells.length);
	for (let y = 0; y < piece.h; y += 1) {
		for (let x = 0; x < piece.w; x += 1) {
			// The new piece is `piece.h` wide and `piece.w` tall
			cells[x * piece.h + (piece.h - 1 - y)] = piece.cells[y * piece.w + x];
		}
	}
	return { w: piece.h, h: piece.w, cells };
}

// Every pixel twice as wide and twice as tall
export function growPiece(piece: Piece): Piece {
	const w = piece.w * 2;
	const h = piece.h * 2;
	const cells = new Uint8Array(w * h);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) {
			cells[y * w + x] = piece.cells[(y >> 1) * piece.w + (x >> 1)];
		}
	}
	return { w, h, cells };
}

// Half the width and height, but only for a piece that is made of 2 × 2 blocks of the same colour
// (such as one that was made bigger), so nothing is lost. Undefined for any other piece.
export function shrinkPiece(piece: Piece): Piece | undefined {
	if (piece.w % 2 !== 0 || piece.h % 2 !== 0) return undefined;
	const w = piece.w / 2;
	const h = piece.h / 2;
	const cells = new Uint8Array(w * h);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) {
			const value = piece.cells[y * 2 * piece.w + x * 2];
			if (
				piece.cells[y * 2 * piece.w + x * 2 + 1] !== value ||
				piece.cells[(y * 2 + 1) * piece.w + x * 2] !== value ||
				piece.cells[(y * 2 + 1) * piece.w + x * 2 + 1] !== value
			)
				return undefined;
			cells[y * w + x] = value;
		}
	}
	return { w, h, cells };
}

// Puts the colours of a piece that has a palette of its own into a picture's palette. Colours the
// palette already has are reused, new ones are added while there is room, and when the palette is
// full a colour becomes the nearest one that is there. Returns the piece in the picture's colours,
// the new palette, and whether any colour had to be swapped for a near one.
export function fitPiece(
	cells: Uint8Array,
	w: number,
	h: number,
	colours: string[],
	palette: string[]
): { piece: Piece; palette: string[]; approximated: boolean } {
	const out = [...palette];
	const map: number[] = [0];
	let approximated = false;
	colours.forEach((colour) => {
		const lower = colour.toLowerCase();
		let at = out.indexOf(lower);
		if (at < 0 && out.length < MAX_COLOURS) {
			out.push(lower);
			at = out.length - 1;
		} else if (at < 0) {
			const wanted = hexToRgb(lower);
			let best = 0;
			let bestDistance = Infinity;
			out.forEach((candidate, index) => {
				const rgb = hexToRgb(candidate);
				const distance = rgb.reduce((sum, value, i) => sum + (value - wanted[i]) ** 2, 0);
				if (distance < bestDistance) {
					bestDistance = distance;
					best = index;
				}
			});
			at = best;
			approximated = true;
		}
		map.push(at + 1);
	});
	const mapped = new Uint8Array(cells.length);
	for (let index = 0; index < cells.length; index += 1) mapped[index] = map[cells[index]] ?? 0;
	return { piece: { w, h, cells: mapped }, palette: out, approximated };
}
