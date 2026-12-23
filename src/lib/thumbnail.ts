// A small picture of a project, for the cards: the art itself for pixel art, and a still,
// scripts-off view of the page for a web page. Only what a picture needs is sent, so the project
// list stays small. No secrets in here, and no browser code.
import { cleanBeatProject } from '#lib/beat.ts';
import { parsePixel } from '#lib/pixel.ts';
import { barHasNotes, cleanSongProject } from '#lib/song.ts';
import { cleanSoundProject, type EffectParams } from '#lib/sound-effect.ts';

export type Thumbnail =
	| { type: 'pixel'; w: number; h: number; palette: string[]; pixels: string; frames: number }
	| { type: 'page'; html: string; css: string }
	// A sound: its recipe, which the card turns into a small wave picture
	| { type: 'sound'; effect: EffectParams }
	// A beat: its rows of 16 hits (the drums first, then the notes), drawn as a small grid of dots
	| { type: 'beat'; rows: string[] }
	// A song: one row for each lane that has notes, with a "1" for each bar that has notes
	| { type: 'song'; lanes: string[] };

// A web page thumbnail only needs the top of the page
const PAGE_PART = 12 * 1024;

// The thumbnail for a project's saved content, or undefined for a kind with no picture yet
export function thumbnailFor(kind: string, data: unknown): Thumbnail | undefined {
	if (kind === 'pixel') {
		const picture = parsePixel(data);
		if (!picture) return undefined;
		return {
			type: 'pixel',
			w: picture.w,
			h: picture.h,
			palette: picture.palette,
			pixels: picture.frames[0].pixels,
			frames: picture.frames.length
		};
	}
	if (kind === 'sound') return { type: 'sound', effect: cleanSoundProject(data).effect };
	if (kind === 'beat') {
		const beat = cleanBeatProject(data);
		return {
			type: 'beat',
			rows: [...Object.values(beat.patterns[0].drums), ...beat.patterns[0].notes.flat()]
		};
	}
	if (kind === 'song') {
		const song = cleanSongProject(data);
		return {
			type: 'song',
			lanes: song.lanes
				.map((lane) =>
					Array.from({ length: song.bars }, (_, bar) => (barHasNotes(lane, bar) ? '1' : '0')).join(
						''
					)
				)
				.filter((row) => row.includes('1'))
		};
	}
	if (kind === 'html' && typeof data === 'object' && data !== null) {
		const { html, css } = data as Record<string, unknown>;
		return {
			type: 'page',
			html: typeof html === 'string' ? html.slice(0, PAGE_PART) : '',
			css: typeof css === 'string' ? css.slice(0, PAGE_PART) : ''
		};
	}
	return undefined;
}
