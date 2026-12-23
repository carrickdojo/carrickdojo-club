// Draws sheet music into a page element with the VexFlow library. `notation.ts` works out what to
// write (note values, rests, ties); this file lays the bars out in rows and gives each bar to
// VexFlow. It is kept apart from the Svelte component so it can be tested without a screen.
//
// The picture is an SVG drawn in the text colour of the page (`currentColor`), so it is dark on
// light in the day and light on dark at night without being drawn again.
import type * as VexFlowModule from 'vexflow/bravura';
import type { KeyName } from '#lib/chords.ts';
import {
	barPieces,
	clefFor,
	spellingOf,
	type Clef,
	type Piece,
	type SheetNote
} from '#lib/notation.ts';

// The VexFlow module, loaded with `import('vexflow/bravura')` by the component (never at the top of
// a file: it is a large library that only this view needs)
export type VexFlow = typeof VexFlowModule;

// One staff: a lane (or a clip being looked at). `bars` has the notes of each bar, in order; an
// empty list is a silent bar.
export type SheetStaff = {
	label: string;
	drums: boolean;
	bars: SheetNote[][];
	// The lane this staff is, so a click on a bar can select it. Left out for a single clip.
	lane?: number;
	// The clef to use. Left out, it is chosen from the notes (while writing it is fixed, so the clef
	// does not change as notes are added).
	clef?: Clef;
};

// Extras drawn with the notes
export type SheetOptions = {
	key?: KeyName;
	// Beats a minute, written above the first staff
	tempo?: number;
	// One chord name a bar (an empty text is no chord), written above the top staff
	chords?: string[];
	// Dynamics (p, mp, mf, f) from how hard the notes are played
	dynamics?: boolean;
};

// Where things ended up, so the page can put a moving line and highlights on top
export type SheetLayout = {
	// For each bar: where its notes start and end across, and the top and bottom of its row
	bars: {
		x: number;
		width: number;
		noteStart: number;
		noteEnd: number;
		top: number;
		bottom: number;
	}[];
	// Every note or rest drawn, and the picture of it
	notes: {
		staff: number;
		bar: number;
		start: number;
		length: number;
		rest: boolean;
		// Where it starts across the page
		x: number;
		element?: SVGElement;
	}[];
	// The area of each bar of each staff, for clicking, with where its top line and its notes are
	cells: {
		staff: number;
		bar: number;
		x: number;
		y: number;
		width: number;
		height: number;
		clef: Clef;
		lineTop: number;
		noteStart: number;
		noteEnd: number;
	}[];
};

// How loud a bar is, from the average velocity of its notes (null: no notes)
export function dynamicFor(notes: SheetNote[]): 'p' | 'mp' | 'mf' | 'f' | null {
	if (notes.length === 0) return null;
	const average = notes.reduce((total, note) => total + note.velocity, 0) / notes.length;
	if (average < 50) return 'p';
	if (average < 80) return 'mp';
	if (average < 105) return 'mf';
	return 'f';
}

const LABEL_WIDTH = 100; // room for the lane name on the left
const MIN_BAR_WIDTH = 170; // a bar is never drawn narrower than this
const MAX_BARS_PER_ROW = 8;
const STAFF_HEIGHT = 120; // one staff and the room for high and low notes
const ROW_GAP = 30; // between one row of staves and the next
const TOP = 14;

// How many bars fit across a page of this width
export function barsPerRow(width: number): number {
	return Math.max(
		1,
		Math.min(MAX_BARS_PER_ROW, Math.floor((width - LABEL_WIDTH - 12) / MIN_BAR_WIDTH))
	);
}

// A rest sits in a different place on each clef
const REST_KEY: Record<Clef, string> = { treble: 'b/4', bass: 'd/3', percussion: 'b/4' };

export function drawSheet(
	vf: VexFlow,
	element: HTMLElement,
	staves: SheetStaff[],
	width: number,
	options: SheetOptions = {}
): SheetLayout {
	const { Renderer, Stave, StaveNote, Voice, Formatter, Beam, Accidental, StaveTie, Dot } = vf;
	element.replaceChildren();
	const layout: SheetLayout = { bars: [], notes: [], cells: [] };
	const key = options.key ?? 'C';
	const spelling = spellingOf(key);
	const total = Math.max(0, ...staves.map((staff) => staff.bars.length));
	if (staves.length === 0 || total === 0) return layout;

	const perRow = Math.min(barsPerRow(width), total);
	const rows = Math.ceil(total / perRow);
	const rowHeight = staves.length * STAFF_HEIGHT + ROW_GAP;
	const barWidth = (width - LABEL_WIDTH - 12) / perRow;

	const renderer = new Renderer(element as HTMLDivElement, Renderer.Backends.SVG);
	renderer.resize(width, TOP + rows * rowHeight);
	const context = renderer.getContext();
	context.setFillStyle('currentColor');
	context.setStrokeStyle('currentColor');

	// The last piece drawn in the bar before, for each staff: a note can be tied across the bar line
	const before: ({ note: InstanceType<VexFlow['StaveNote']>; piece: Piece } | undefined)[] = [];
	const clefs = staves.map((staff) => staff.clef ?? clefFor(staff.bars.flat(), staff.drums));

	for (let row = 0; row < rows; row++) {
		staves.forEach((staff, staffIndex) => {
			const y = TOP + row * rowHeight + staffIndex * STAFF_HEIGHT;
			const clef = clefs[staffIndex];
			context.setFont('Academico', 12, 'bold');
			if (row === 0 && staffIndex === 0 && options.tempo) {
				context.fillText(`♩ = ${options.tempo}`, LABEL_WIDTH, y + 8);
			}
			context.fillText(
				staff.label.length > 13 ? `${staff.label.slice(0, 12)}…` : staff.label,
				4,
				y + 62
			);

			for (let column = 0; column < perRow; column++) {
				const bar = row * perRow + column;
				if (bar >= total) break;
				const stave = new Stave(LABEL_WIDTH + column * barWidth, y + 20, barWidth);
				if (column === 0) stave.addClef(clef);
				if (column === 0 && !staff.drums && key !== 'C') stave.addKeySignature(key);
				if (row === 0 && column === 0) stave.addTimeSignature('4/4');
				if (staffIndex === 0) stave.setMeasure(bar + 1);
				stave.setContext(context).draw();

				// The notes and rests of the bar
				const pieces = barPieces(staff.bars[bar] ?? [], staff.drums, spelling);
				const wholeRest = pieces.length === 1 && pieces[0].rest && pieces[0].length === 16;
				const notes = pieces.map((piece) => {
					const note = new StaveNote({
						keys: piece.rest ? [REST_KEY[clef]] : piece.keys,
						duration: piece.duration + (piece.rest ? 'r' : ''),
						clef,
						alignCenter: wholeRest,
						...(staff.drums ? { stemDirection: 1 } : {})
					});
					if (piece.dots > 0) Dot.buildAndAttach([note], { all: true });
					return note;
				});
				const voice = new Voice({ numBeats: 4, beatValue: 4 }).setStrict(false);
				voice.addTickables(notes);
				if (!staff.drums) Accidental.applyAccidentals([voice], key);
				const beams = Beam.generateBeams(notes, staff.drums ? { stemDirection: 1 } : {});
				new Formatter()
					.joinVoices([voice])
					.format([voice], Math.max(40, stave.getNoteEndX() - stave.getNoteStartX() - 14));
				voice.draw(context, stave);
				if (staffIndex === 0) {
					layout.bars[bar] = {
						x: stave.getX(),
						width: barWidth,
						noteStart: stave.getNoteStartX(),
						noteEnd: stave.getNoteEndX(),
						top: TOP + row * rowHeight,
						bottom: TOP + row * rowHeight + staves.length * STAFF_HEIGHT
					};
				}
				layout.cells.push({
					staff: staffIndex,
					bar,
					x: stave.getX(),
					y,
					width: barWidth,
					height: STAFF_HEIGHT,
					clef,
					lineTop: stave.getYForLine(0),
					noteStart: stave.getNoteStartX(),
					noteEnd: stave.getNoteEndX()
				});
				pieces.forEach((piece, index) => {
					layout.notes.push({
						staff: staffIndex,
						bar,
						start: piece.start,
						length: piece.length,
						rest: piece.rest,
						x: notes[index].getAbsoluteX(),
						element: notes[index].getSVGElement()
					});
				});
				// Chord names above the top staff
				const chord = staffIndex === 0 ? (options.chords?.[bar] ?? '') : '';
				if (chord) {
					context.setFont('Academico', 12, 'bold');
					context.fillText(chord, stave.getNoteStartX() + 4, y + 14);
				}
				// A dynamic under the staff where the loudness changes
				if (options.dynamics && !staff.drums) {
					const now = dynamicFor(staff.bars[bar] ?? []);
					let before: ReturnType<typeof dynamicFor> = null;
					for (let back = bar - 1; back >= 0 && !before; back--)
						before = dynamicFor(staff.bars[back] ?? []);
					if (now && now !== before) {
						context.setFont('Academico', 13, 'bold', 'italic');
						context.fillText(now, stave.getNoteStartX() + 4, y + 108);
					}
				}
				for (const beam of beams) beam.setContext(context).draw();

				// A long note that goes over the bar line: a tie from the last piece of the bar before to
				// the first piece of this bar. At the start of a row the tie is drawn in two halves, one
				// running out of the end of the last row and one running in from the left.
				const first = pieces[0];
				const last = before[staffIndex];
				if (first && first.tieIn.length > 0 && last && !last.piece.rest) {
					const pairs = first.tieIn
						.map((name) => [last.piece.keys.indexOf(name), first.keys.indexOf(name)] as const)
						.filter(([from, to]) => from >= 0 && to >= 0);
					if (pairs.length > 0) {
						const firstIndexes = pairs.map(([from]) => from);
						const lastIndexes = pairs.map(([, to]) => to);
						const sameRow = column > 0;
						new StaveTie({
							firstNote: sameRow ? last.note : null,
							lastNote: notes[0],
							firstIndexes,
							lastIndexes
						})
							.setContext(context)
							.draw();
						if (!sameRow) {
							new StaveTie({ firstNote: last.note, lastNote: null, firstIndexes, lastIndexes })
								.setContext(context)
								.draw();
						}
					}
				}
				before[staffIndex] = pieces.length
					? { note: notes[notes.length - 1], piece: pieces[pieces.length - 1] }
					: undefined;

				// Ties join the pieces of one long note
				pieces.forEach((piece, index) => {
					if (!piece.tied || index === 0) return;
					const indexes = piece.keys.map((_, at) => at);
					new StaveTie({
						firstNote: notes[index - 1],
						lastNote: notes[index],
						firstIndexes: indexes,
						lastIndexes: indexes
					})
						.setContext(context)
						.draw();
				});
			}
		});
	}
	return layout;
}
