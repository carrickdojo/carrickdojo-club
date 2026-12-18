// The avatar parts: the pieces the pixel art tool can put together into a 64 × 64 avatar (a body,
// a face, a hat and so on). Everything here is plain data and small functions, so it can be tested
// without a browser.
//
// Every part is drawn as text. One letter is one pixel, and a dot is see through. The letters mean
// colours (see COLOURS). Two letters are special: B is the body colour the member chose, and S is a
// darker shade of it.
//
// Most parts are the same on the left and the right, so only the LEFT half of each row is written
// and the computer adds the mirror image. A part with `rows` instead of `half` is written in full.
//
// All of these are our own drawings. They are in the spirit of games and tech, but none of them is a
// copy of someone else's character.

export type Selection = {
	body: string;
	colour: string;
	face: string;
	hat: string;
	worn: string;
	held: string;
	belt: string;
	backdrop: string;
};

export type TabId = 'body' | 'face' | 'hat' | 'worn' | 'held' | 'belt' | 'backdrop';

export const TABS: { id: TabId; label: string }[] = [
	{ id: 'body', label: 'Body' },
	{ id: 'face', label: 'Face' },
	{ id: 'hat', label: 'Hat' },
	{ id: 'worn', label: 'Wear' },
	{ id: 'held', label: 'Hold' },
	{ id: 'belt', label: 'Belt' },
	{ id: 'backdrop', label: 'Scene' }
];

// What each letter means. There are few of them on purpose: an avatar may use 32 colours at most.
export const COLOURS: Record<string, string> = {
	k: '#1f1b2e',
	w: '#ffffff',
	g: '#9aa3b2',
	d: '#4a5060',
	r: '#e03131',
	o: '#f08c00',
	y: '#fcc419',
	l: '#94d82d',
	n: '#2f9e44',
	c: '#3bc9db',
	b: '#3b82f6',
	i: '#4c3a99',
	p: '#9c36b5',
	m: '#f783ac',
	e: '#8d5524',
	a: '#0b1d3a'
};

// The colours a member can give the body. The last three are skin tones.
export const BODY_COLOURS: { id: string; label: string; colour: string }[] = [
	{ id: 'green', label: 'Green', colour: '#51cf66' },
	{ id: 'blue', label: 'Blue', colour: '#4dabf7' },
	{ id: 'red', label: 'Red', colour: '#ff6b6b' },
	{ id: 'yellow', label: 'Yellow', colour: '#ffd43b' },
	{ id: 'orange', label: 'Orange', colour: '#ffa94d' },
	{ id: 'purple', label: 'Purple', colour: '#b197fc' },
	{ id: 'pink', label: 'Pink', colour: '#faa2c1' },
	{ id: 'teal', label: 'Teal', colour: '#38d9a9' },
	{ id: 'grey', label: 'Grey', colour: '#adb5bd' },
	{ id: 'skin-1', label: 'Light skin', colour: '#f6d2a9' },
	{ id: 'skin-2', label: 'Medium skin', colour: '#c68642' },
	{ id: 'skin-3', label: 'Dark skin', colour: '#8d5524' }
];

export const SIZE = 64;

type Grid = (string | null)[];
const newGrid = (): Grid => new Array<string | null>(SIZE * SIZE).fill(null);

function set(g: Grid, x: number, y: number, key: string | null): void {
	if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
	g[y * SIZE + x] = key;
}
const get = (g: Grid, x: number, y: number): string | null =>
	x < 0 || y < 0 || x >= SIZE || y >= SIZE ? null : (g[y * SIZE + x] ?? null);

function rect(g: Grid, x0: number, y0: number, x1: number, y1: number, key: string | null): void {
	for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) set(g, x, y, key);
}

function ellipse(g: Grid, cx: number, cy: number, rx: number, ry: number, key: string): void {
	for (let y = cy - ry; y <= cy + ry; y += 1) {
		for (let x = cx - rx; x <= cx + rx; x += 1) {
			const dx = (x - cx) / (rx + 0.5);
			const dy = (y - cy) / (ry + 0.5);
			if (dx * dx + dy * dy <= 1) set(g, x, y, key);
		}
	}
}

// ---- the bodies ----
// Each body is drawn with B, plus a few other letters for details. The shade and the black outline
// are added afterwards (see `finishBody`).
const BODIES: { id: string; label: string; draw: (g: Grid) => void }[] = [
	{
		id: 'round',
		label: 'Round',
		draw: (g) => {
			rect(g, 28, 38, 35, 47, 'B');
			ellipse(g, 32, 27, 16, 15, 'B');
			ellipse(g, 32, 66, 22, 20, 'B');
		}
	},
	{
		id: 'square',
		label: 'Square',
		draw: (g) => {
			rect(g, 28, 38, 35, 47, 'B');
			rect(g, 16, 12, 47, 41, 'B');
			for (const [x, y] of [
				[16, 12],
				[47, 12],
				[16, 41],
				[47, 41]
			] as const)
				set(g, x, y, null);
			rect(g, 10, 46, 53, 63, 'B');
			set(g, 10, 46, null);
			set(g, 53, 46, null);
		}
	},
	{
		id: 'robot',
		label: 'Robot',
		draw: (g) => {
			rect(g, 31, 6, 32, 11, 'd');
			rect(g, 30, 2, 33, 5, 'r');
			rect(g, 13, 22, 15, 31, 'd');
			rect(g, 48, 22, 50, 31, 'd');
			rect(g, 28, 40, 35, 47, 'd');
			rect(g, 16, 12, 47, 41, 'B');
			rect(g, 10, 46, 53, 63, 'B');
			for (const [x, y] of [
				[18, 14],
				[45, 14],
				[18, 39],
				[45, 39]
			] as const)
				set(g, x, y, 'g');
			rect(g, 28, 52, 35, 56, 'c');
		}
	},
	{
		id: 'monster',
		label: 'Blocky monster',
		draw: (g) => {
			ellipse(g, 19, 10, 3, 5, 'y');
			ellipse(g, 44, 10, 3, 5, 'y');
			rect(g, 14, 14, 49, 42, 'B');
			rect(g, 8, 46, 55, 63, 'B');
			rect(g, 10, 44, 53, 45, 'B');
			rect(g, 18, 16, 21, 19, 'S');
			rect(g, 40, 35, 44, 38, 'S');
			rect(g, 13, 50, 17, 53, 'S');
			rect(g, 46, 56, 50, 59, 'S');
		}
	},
	{
		id: 'alien',
		label: 'Alien',
		draw: (g) => {
			rect(g, 24, 6, 25, 12, 'B');
			rect(g, 38, 6, 39, 12, 'B');
			ellipse(g, 24, 4, 2, 2, 'y');
			ellipse(g, 39, 4, 2, 2, 'y');
			rect(g, 29, 40, 34, 47, 'B');
			ellipse(g, 32, 26, 14, 17, 'B');
			ellipse(g, 32, 68, 17, 22, 'B');
		}
	},
	{
		id: 'ghost',
		label: 'Ghost',
		draw: (g) => {
			ellipse(g, 32, 27, 17, 16, 'B');
			rect(g, 15, 27, 48, 56, 'B');
			// A wavy bottom edge
			for (let x = 15; x <= 48; x += 1) {
				const low = Math.floor((x - 15) / 4) % 2 === 0 ? 62 : 58;
				rect(g, x, 57, x, low, 'B');
			}
		}
	}
];

// Adds the darker edge (S) and then the black outline round a body
function finishBody(g: Grid): void {
	const copy = g.slice();
	for (let y = 0; y < SIZE; y += 1) {
		for (let x = 0; x < SIZE; x += 1) {
			if (get(copy, x, y) !== 'B') continue;
			if (get(copy, x + 1, y) === null || get(copy, x, y + 1) === null) set(g, x, y, 'S');
		}
	}
	outline(g);
}

// Puts a black outline in every empty cell that touches the picture
function outline(g: Grid): void {
	const copy = g.slice();
	for (let y = 0; y < SIZE; y += 1) {
		for (let x = 0; x < SIZE; x += 1) {
			if (get(copy, x, y) !== null) continue;
			if (
				get(copy, x - 1, y) !== null ||
				get(copy, x + 1, y) !== null ||
				get(copy, x, y - 1) !== null ||
				get(copy, x, y + 1) !== null
			)
				set(g, x, y, 'k');
		}
	}
}

// ---- the small parts ----
type Part = {
	id: string;
	label: string;
	// The left half of each row. The right half is the mirror image.
	half?: string[];
	// Or the whole of each row, for a part that is not the same on both sides
	rows?: string[];
	// Where the part goes. `x` is the left edge; without it the part is centred.
	x?: number;
	y?: number;
	// Or the row its bottom edge sits on (hats sit on the head)
	bottom?: number;
	// How many times bigger each pixel is drawn (2 makes the part twice as wide and tall)
	scale?: number;
	// A black outline round it (the default is yes)
	outline?: boolean;
	// Only drawn where the body is
	onBody?: boolean;
};

function fullRows(part: Part): string[] {
	if (part.rows) return part.rows;
	const half = part.half ?? [];
	const width = Math.max(0, ...half.map((row) => row.length));
	return half.map((row) => {
		const left = row.padStart(width, '.');
		return left + [...left].reverse().join('');
	});
}

function drawPart(g: Grid, part: Part, body: Grid | undefined): void {
	const size = part.scale ?? 1;
	const rows = fullRows(part).flatMap((row) => {
		const wide = [...row].map((letter) => letter.repeat(size)).join('');
		return Array.from({ length: size }, () => wide);
	});
	const width = Math.max(0, ...rows.map((row) => row.length));
	const x0 = part.x ?? Math.floor((SIZE - width) / 2);
	const y0 = part.y ?? (part.bottom ?? 0) - rows.length + (part.bottom === undefined ? 0 : 1);
	const layer = newGrid();
	rows.forEach((row, dy) => {
		[...row].forEach((letter, dx) => {
			if (letter === '.') return;
			if (part.onBody && body && get(body, x0 + dx, y0 + dy) === null) return;
			set(layer, x0 + dx, y0 + dy, letter);
		});
	});
	if (part.outline !== false && !part.onBody) outline(layer);
	layer.forEach((key, index) => {
		if (key !== null) g[index] = key;
	});
}

// What a face looks like. The anchor is the same for all of them, so they swap cleanly.
const faceAt = { x: 21, y: 22 };
const FACES: Part[] = [
	{
		id: 'happy',
		label: 'Happy',
		rows: [
			'......................',
			'....kk..........kk....',
			'....kk..........kk....',
			'......................',
			'......................',
			'..mm..............mm..',
			'......k........k......',
			'.......kkkkkkkk.......'
		]
	},
	{
		id: 'wink',
		label: 'Wink',
		rows: [
			'......................',
			'....kk................',
			'....kk.........kkkk...',
			'......................',
			'......................',
			'..mm..............mm..',
			'......k........k......',
			'.......kkkkkkkk.......'
		]
	},
	{
		id: 'cool',
		label: 'Cool',
		rows: [
			'......................',
			'..kkkkkkkkkkkkkkkkkk..',
			'..kkkkkk..kk..kkkkkk..',
			'...kkkk........kkkk...',
			'......................',
			'......................',
			'......k........k......',
			'.......kkkkkkkk.......'
		]
	},
	{
		id: 'wow',
		label: 'Surprised',
		rows: [
			'......................',
			'...kkk..........kkk...',
			'...kwk..........kwk...',
			'...kkk..........kkk...',
			'......................',
			'......................',
			'..........kkkk........',
			'..........k..k........',
			'..........kkkk........'
		]
	},
	{
		id: 'grin',
		label: 'Big grin',
		rows: [
			'......................',
			'....kk..........kk....',
			'....kk..........kk....',
			'......................',
			'......................',
			'......................',
			'.....kkkkkkkkkkkk.....',
			'.....kwwwwwwwwwwk.....',
			'......kkkkkkkkkk......'
		]
	},
	{
		id: 'fangs',
		label: 'Fangs',
		rows: [
			'......................',
			'...kk............kk...',
			'....kkk........kkk....',
			'.....kk.........kk....',
			'......................',
			'......................',
			'....kkkkkkkkkkkkkk....',
			'....kwk........kwk....',
			'.....k..........k.....'
		]
	},
	{
		id: 'cyclops',
		label: 'One eye',
		rows: [
			'........kkkkkk........',
			'.......kkwwwwkk.......',
			'.......kwwkkwwk.......',
			'.......kkwwwwkk.......',
			'........kkkkkk........',
			'......................',
			'.......k......k.......',
			'........kkkkkk........'
		]
	}
].map((part) => ({ ...part, ...faceAt, outline: false }));

const HATS: Part[] = [
	{
		id: 'cone',
		label: 'Traffic cone',
		half: ['r', 'rr', 'rw', 'rww', 'rrr', 'rrrr', 'rrrrr', 'ddddddd']
	},
	{
		id: 'wizard',
		label: 'Wizard',
		half: ['p', 'pp', 'pp', 'ppy', 'ppp', 'pppp', 'ppppp', 'iiiiiiiiii']
	},
	{
		id: 'chef',
		label: 'Chef',
		half: ['..www', '.wwwww', 'wwwwww', 'wwwwww', 'wwwwww', 'gggggg']
	},
	{ id: 'party', label: 'Party', half: ['y', 'm', 'mb', 'mbm', 'mbmb', 'mbmbm'] },
	{
		id: 'propeller',
		label: 'Propeller',
		half: ['rrrrr', 'd', '..bb', '.bbbr', 'bbbrr', 'bbbrr', 'yyyyyy']
	},
	{ id: 'crown', label: 'Crown', half: ['.y..y', 'yyyyy', 'yyyyr', 'yyyyy', 'ooooo'] },
	{
		id: 'pirate',
		label: 'Pirate',
		half: ['...dd', '..ddd', '.dddd', 'ddddw', 'dddww', 'ddddd', 'dddddd']
	},
	{
		id: 'viking',
		label: 'Viking',
		half: ['w.......', 'ww..gggg', '.wgggggg', '..gggggg', '..dddddd']
	},
	{
		id: 'tophat',
		label: 'Top hat',
		half: ['...dddd', '...dddd', '...dddd', '...rrrr', 'ddddddd']
	},
	{
		id: 'cat',
		label: 'Cat ears',
		half: ['.B......', '.BB.....', '.BmB....', 'BBBBB...']
	},
	{
		id: 'workcap',
		label: 'Work cap',
		half: ['y', '..bbbbbb', '.bbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'dddddddd']
	}
].map((part) => ({ ...part, bottom: 19, scale: 2 }));

const GLASSES = (frame: string): string[] => [
	'..' + frame.repeat(7) + '..',
	'..' + frame + '.....' + frame + '.' + frame,
	'..' + frame + '.....' + frame + '..',
	'..' + frame.repeat(7) + '..'
];

const WORN: Part[] = [
	{ id: 'glasses', label: 'Round glasses', half: GLASSES('d'), x: 21, y: 22 },
	{ id: 'red-glasses', label: 'Red glasses', half: GLASSES('r'), x: 21, y: 22 },
	{ id: 'goggles', label: 'Lab goggles', half: GLASSES('o'), x: 21, y: 22 },
	{
		id: 'visor',
		label: 'VR visor',
		half: ['ddddddddddddd', 'dcccccccccccc', 'dcccccccccccc', 'dcccccccccccc', 'ddddddddddddd'],
		y: 21
	},
	{
		id: 'headband',
		label: 'Ninja headband',
		half: ['rrrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrrr'],
		y: 17,
		onBody: true
	},
	{
		id: 'moustache',
		label: 'Big moustache',
		half: ['.eeeeeeee', 'ee.eeeeee'],
		y: 26
	}
];

const HELD: Part[] = [
	{
		id: 'wrench',
		label: 'Wrench',
		rows: ['gg.gg', 'g...g', 'ggggg', '.ggg.', '..g..', '..g..', '..g..', '..r..', '..r..', '..r..']
	},
	{
		id: 'sword',
		label: 'Sword',
		rows: [
			'..w..',
			'..g..',
			'..g..',
			'..g..',
			'..g..',
			'..g..',
			'..g..',
			'yyyyy',
			'..e..',
			'..e..',
			'..y..'
		]
	},
	{
		id: 'potion',
		label: 'Potion',
		rows: ['..e..', '..w..', '..w..', '.www.', 'wmmmw', 'wmmmw', 'wmmmw', '.www.']
	},
	{
		id: 'flask',
		label: 'Science flask',
		rows: ['..w..', '..w..', '.wlw.', 'wlllw', 'wlllw', 'wwwww']
	},
	{
		id: 'joystick',
		label: 'Joystick',
		rows: ['.rrr.', '.rrr.', '..d..', '..d..', 'ddddd', 'ddyrd', 'ddddd']
	},
	{
		id: 'rocket',
		label: 'Rocket',
		rows: ['..r..', '.rrr.', '.www.', '.wcw.', '.www.', '.www.', 'rwwwr', 'r.o.r', '..y..']
	},
	{
		id: 'heart',
		label: 'Heart',
		rows: ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']
	},
	{
		id: 'coin',
		label: 'Coin',
		rows: ['.yyyy.', 'yoyyyy', 'yoyyyy', 'yoyyyy', 'yyyyyy', '.yyyy.']
	}
].map((part) => ({ ...part, x: 44, bottom: 62, scale: 2 }));

const beltAt = (colour: string): Part => ({
	id: '',
	label: '',
	rows: [
		colour.repeat(SIZE),
		colour.repeat(SIZE),
		colour.repeat(SIZE),
		'.'.repeat(29) + 'dd' + 'dd'.repeat(1) + '.'.repeat(31),
		'.'.repeat(29) + 'dd' + 'dd' + '.'.repeat(31)
	],
	x: 0,
	y: 54,
	onBody: true
});

const BELTS: { id: string; label: string; colour: string }[] = [
	{ id: 'white', label: 'White belt', colour: 'w' },
	{ id: 'yellow', label: 'Yellow belt', colour: 'y' },
	{ id: 'green', label: 'Green belt', colour: 'n' },
	{ id: 'blue', label: 'Blue belt', colour: 'b' },
	{ id: 'purple', label: 'Purple belt', colour: 'p' },
	{ id: 'red', label: 'Red belt', colour: 'r' },
	{ id: 'black', label: 'Black belt', colour: 'd' }
];

// ---- the scenes behind the avatar ----
const STARS: [number, number][] = [
	[5, 6],
	[14, 20],
	[24, 4],
	[41, 9],
	[55, 5],
	[58, 24],
	[7, 40],
	[60, 44],
	[4, 58],
	[56, 60]
];

const SCENES: { id: string; label: string; draw: (g: Grid) => void }[] = [
	{
		id: 'sky',
		label: 'Sky',
		draw: (g) => {
			rect(g, 0, 0, 63, 63, 'c');
			ellipse(g, 12, 12, 8, 4, 'w');
			ellipse(g, 52, 22, 7, 3, 'w');
			ellipse(g, 56, 50, 6, 3, 'w');
		}
	},
	{
		id: 'night',
		label: 'Night',
		draw: (g) => {
			rect(g, 0, 0, 63, 63, 'a');
			for (const [x, y] of STARS) set(g, x, y, 'y');
		}
	},
	{
		id: 'sunset',
		label: 'Sunset',
		draw: (g) => {
			rect(g, 0, 0, 63, 20, 'm');
			rect(g, 0, 21, 63, 40, 'o');
			rect(g, 0, 41, 63, 63, 'r');
		}
	},
	{
		id: 'matrix',
		label: 'Code rain',
		draw: (g) => {
			rect(g, 0, 0, 63, 63, 'a');
			for (let y = 0; y < SIZE; y += 1)
				for (let x = 0; x < SIZE; x += 3) if ((x * 7 + y * 13) % 5 === 0) set(g, x, y, 'n');
		}
	},
	{
		id: 'space',
		label: 'Space',
		draw: (g) => {
			rect(g, 0, 0, 63, 63, 'a');
			for (const [x, y] of STARS) set(g, x, y, 'w');
			ellipse(g, 52, 13, 7, 7, 'p');
			rect(g, 43, 13, 61, 13, 'm');
		}
	},
	{
		id: 'hills',
		label: 'Hills',
		draw: (g) => {
			rect(g, 0, 0, 63, 63, 'c');
			ellipse(g, 12, 70, 30, 22, 'n');
			ellipse(g, 52, 72, 30, 22, 'l');
		}
	},
	{
		id: 'checker',
		label: 'Checks',
		draw: (g) => {
			for (let y = 0; y < SIZE; y += 1)
				for (let x = 0; x < SIZE; x += 1) set(g, x, y, ((x >> 3) + (y >> 3)) % 2 === 0 ? 'b' : 'c');
		}
	},
	{
		id: 'stripes',
		label: 'Stripes',
		draw: (g) => {
			for (let y = 0; y < SIZE; y += 1)
				for (let x = 0; x < SIZE; x += 1) set(g, x, y, ((x + y) >> 3) % 2 === 0 ? 'y' : 'o');
		}
	}
];

// ---- what the panel offers, tab by tab ----
export type Choice = { id: string; label: string };
const NONE: Choice = { id: 'none', label: 'Nothing' };

export const CHOICES: Record<TabId, Choice[]> = {
	body: BODIES.map(({ id, label }) => ({ id, label })),
	face: FACES.map(({ id, label }) => ({ id, label })),
	hat: [NONE, ...HATS.map(({ id, label }) => ({ id, label }))],
	worn: [NONE, ...WORN.map(({ id, label }) => ({ id, label }))],
	held: [NONE, ...HELD.map(({ id, label }) => ({ id, label }))],
	belt: [NONE, ...BELTS.map(({ id, label }) => ({ id, label }))],
	backdrop: [NONE, ...SCENES.map(({ id, label }) => ({ id, label }))]
};

export const DEFAULT_SELECTION: Selection = {
	body: 'round',
	colour: 'green',
	face: 'happy',
	hat: 'none',
	worn: 'none',
	held: 'none',
	belt: 'none',
	backdrop: 'none'
};

// Makes a selection safe: anything unknown becomes the default
export function cleanSelection(value: Partial<Selection>): Selection {
	const out = { ...DEFAULT_SELECTION };
	for (const tab of TABS) {
		const wanted = value[tab.id];
		if (wanted && CHOICES[tab.id].some((choice) => choice.id === wanted)) out[tab.id] = wanted;
	}
	if (value.colour && BODY_COLOURS.some((item) => item.id === value.colour))
		out.colour = value.colour;
	return out;
}

// A darker shade of a colour, for the edge of the body
function darker(hex: string): string {
	const part = (index: number): string =>
		Math.round(parseInt(hex.slice(index, index + 2), 16) * 0.72)
			.toString(16)
			.padStart(2, '0');
	return '#' + part(1) + part(3) + part(5);
}

// Puts a selection together. The result is a picture of 64 × 64 numbers (0 is see through) and its
// palette, which is what the pixel art tool saves.
export function composeAvatar(selection: Selection): { palette: string[]; pixels: Uint8Array } {
	const grid = newGrid();
	const scene = SCENES.find((item) => item.id === selection.backdrop);
	scene?.draw(grid);

	const body = newGrid();
	(BODIES.find((item) => item.id === selection.body) ?? BODIES[0]).draw(body);
	finishBody(body);
	body.forEach((key, index) => {
		if (key !== null) grid[index] = key;
	});

	const belt = BELTS.find((item) => item.id === selection.belt);
	if (belt) drawPart(grid, beltAt(belt.colour), body);
	const face = FACES.find((item) => item.id === selection.face) ?? FACES[0];
	drawPart(grid, face, body);
	const worn = WORN.find((item) => item.id === selection.worn);
	if (worn) drawPart(grid, worn, body);
	const held = HELD.find((item) => item.id === selection.held);
	if (held) drawPart(grid, held, body);
	const hat = HATS.find((item) => item.id === selection.hat);
	if (hat) drawPart(grid, hat, body);

	const main = (BODY_COLOURS.find((item) => item.id === selection.colour) ?? BODY_COLOURS[0])
		.colour;
	const colourOf = (key: string): string =>
		key === 'B' ? main : key === 'S' ? darker(main) : (COLOURS[key] ?? '#ff00ff');
	const palette: string[] = [];
	const pixels = new Uint8Array(SIZE * SIZE);
	grid.forEach((key, index) => {
		if (key === null) return;
		const colour = colourOf(key);
		let at = palette.indexOf(colour);
		if (at < 0) {
			palette.push(colour);
			at = palette.length - 1;
		}
		pixels[index] = at + 1;
	});
	return { palette, pixels };
}

// A random look. Tabs named in `locked` keep what they have.
export function randomSelection(
	from: Selection,
	locked: ReadonlySet<string>,
	pick: () => number = Math.random
): Selection {
	const choose = (list: { id: string }[]): string => list[Math.floor(pick() * list.length)].id;
	const out = { ...from };
	if (!locked.has('body')) {
		out.body = choose(CHOICES.body);
		out.colour = choose(BODY_COLOURS);
	}
	for (const tab of ['face', 'hat', 'worn', 'held', 'belt', 'backdrop'] as const) {
		if (locked.has(tab)) continue;
		// Hats, things worn and held, and belts are left out about half the time, scenes less often
		const empty = tab === 'backdrop' ? 0.3 : tab === 'face' ? 0 : 0.5;
		out[tab] = pick() < empty ? 'none' : choose(CHOICES[tab].filter((item) => item.id !== 'none'));
	}
	return out;
}

// One part on its own, cropped to its edges, as a piece with its own palette: for the stamp
// gallery. Parts that colour themselves from the body use a plain green body colour here. Returns
// undefined for a part that doesn't exist.
export function partStamp(
	tab: 'face' | 'hat' | 'worn' | 'held',
	id: string
): { w: number; h: number; palette: string[]; cells: Uint8Array } | undefined {
	const list = { face: FACES, hat: HATS, worn: WORN, held: HELD }[tab];
	const part = list.find((item) => item.id === id);
	if (!part) return undefined;
	const grid = newGrid();
	// A body that covers everything, so parts that only show on the body are drawn in full
	const body = newGrid().fill('B');
	drawPart(grid, part, body);
	let left = SIZE;
	let top = SIZE;
	let right = -1;
	let bottom = -1;
	grid.forEach((key, index) => {
		if (key === null) return;
		const x = index % SIZE;
		const y = Math.floor(index / SIZE);
		left = Math.min(left, x);
		right = Math.max(right, x);
		top = Math.min(top, y);
		bottom = Math.max(bottom, y);
	});
	if (right < 0) return undefined;
	const main = BODY_COLOURS[0].colour;
	const colourOf = (key: string): string =>
		key === 'B' ? main : key === 'S' ? darker(main) : (COLOURS[key] ?? '#ff00ff');
	const w = right - left + 1;
	const h = bottom - top + 1;
	const palette: string[] = [];
	const cells = new Uint8Array(w * h);
	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) {
			const key = grid[(top + y) * SIZE + left + x];
			if (key === null) continue;
			const colour = colourOf(key);
			let at = palette.indexOf(colour);
			if (at < 0) {
				palette.push(colour);
				at = palette.length - 1;
			}
			cells[y * w + x] = at + 1;
		}
	}
	return { w, h, palette, cells };
}
