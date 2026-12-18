// The stamp gallery's pictures: small drawings that can be stamped onto a picture. They are grouped
// into categories. A stamp has its own colours (a palette) and see through cells, like any piece of
// a picture. The gallery (`StampGallery.svelte`) only knows about the types in this file, so other
// parts of the site can show the same gallery with their own categories later.
import { CHOICES, partStamp } from '#lib/pixel-parts.ts';
import { STAMPS } from '#lib/pixel.ts';

export type Stamp = {
	id: string;
	label: string;
	w: number;
	h: number;
	// Colours as '#rrggbb' and cells that are 0 (see through) or a place in the palette. A stamp
	// with `tint` has no palette of its own: it is drawn in the colour being used.
	palette: string[];
	cells: Uint8Array;
	tint?: boolean;
};

export type StampCategory = { id: string; label: string; stamps: Stamp[] };

// The built-in shapes, which take the colour being drawn with
const shapes: Stamp[] = STAMPS.map((item) => {
	const w = item.rows[0].length;
	const h = item.rows.length;
	const cells = new Uint8Array(w * h);
	item.rows.forEach((row, y) =>
		[...row].forEach((mark, x) => (cells[y * w + x] = mark === '#' ? 1 : 0))
	);
	return { id: item.id, label: item.label, w, h, palette: [], cells, tint: true };
});

// Turns some of the avatar parts into stamps
function fromParts(tab: 'face' | 'hat' | 'worn' | 'held', ids: string[]): Stamp[] {
	const out: Stamp[] = [];
	for (const id of ids) {
		const part = partStamp(tab, id);
		const label = CHOICES[tab].find((choice) => choice.id === id)?.label ?? id;
		if (part) out.push({ id: `${tab}-${id}`, label, ...part });
	}
	return out;
}

const ids = (tab: 'face' | 'hat' | 'worn' | 'held'): string[] =>
	CHOICES[tab].filter((choice) => choice.id !== 'none').map((choice) => choice.id);

// Built once, the first time it is asked for
let cached: StampCategory[] | undefined;

export function stampCategories(): StampCategory[] {
	cached ??= [
		{ id: 'shapes', label: 'Shapes', stamps: shapes },
		{ id: 'hats', label: 'Hats', stamps: fromParts('hat', ids('hat')) },
		{ id: 'faces', label: 'Faces', stamps: fromParts('face', ids('face')) },
		{ id: 'wear', label: 'Wear', stamps: fromParts('worn', ids('worn')) },
		{
			id: 'gaming',
			label: 'Gaming',
			stamps: fromParts('held', ['sword', 'joystick', 'heart', 'coin'])
		},
		{
			id: 'science',
			label: 'Science and tech',
			stamps: fromParts('held', ['wrench', 'potion', 'flask', 'rocket'])
		}
	];
	return cached;
}
