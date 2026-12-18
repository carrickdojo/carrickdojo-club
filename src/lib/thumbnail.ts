// A small picture of a project, for the cards: the art itself for pixel art, and a still,
// scripts-off view of the page for a web page. Only what a picture needs is sent, so the project
// list stays small. No secrets in here, and no browser code.
import { parsePixel } from '#lib/pixel.ts';

export type Thumbnail =
	| { type: 'pixel'; w: number; h: number; palette: string[]; pixels: string; frames: number }
	| { type: 'page'; html: string; css: string };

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
