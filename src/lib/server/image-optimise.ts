// Makes an uploaded picture as small as it can be, without making it look worse. Server code only.
//
// - SVG drawings are checked (no scripts, links or embedded pictures) and tidied, nothing more.
// - Everything else (PNG, JPEG, WebP) is saved again as WebP: turned the right way up, shrunk to at
//   most 1600 pixels on its longest side, and stripped of hidden data such as the place a photo was
//   taken (sharp removes it by default). Tiny pictures are kept exactly, and bigger ones also get
//   a 320 pixel thumbnail for lists.
// The original file is never kept.
import sharp from 'sharp';
import {
	FULL_SIDE,
	MAX_IMAGE_BYTES,
	MAX_STORED_BYTES,
	readImage,
	THUMB_SIDE,
	tidySvg
} from '#lib/image-rules.js';

export type Optimised = {
	// The file to store, and what it is
	data: Uint8Array<ArrayBuffer>;
	extension: 'svg' | 'webp';
	contentType: string;
	width: number;
	height: number;
	// A small copy for lists (not for SVG, or for pictures that are small already)
	thumb?: { data: Uint8Array<ArrayBuffer>; width: number; height: number };
};

// The picture format sharp should find inside a file with each ending
const FORMAT: Record<string, string> = { png: 'png', jpg: 'jpeg', jpeg: 'jpeg', webp: 'webp' };

export async function optimise(
	bytes: Uint8Array,
	extension: string
): Promise<Optimised | { error: string }> {
	if (extension === 'svg') {
		const text = tidySvg(new TextDecoder().decode(bytes));
		const data = new TextEncoder().encode(text);
		const shape = readImage(data, 'svg');
		if (!shape)
			return {
				error:
					'That SVG has scripts, links or pictures inside it, or no size (viewBox). It cannot be used.'
			};
		if (data.length > MAX_IMAGE_BYTES)
			return { error: 'That SVG is over 300 KB. Make it simpler.' };
		return { data, extension: 'svg', contentType: 'image/svg+xml', ...shape };
	}

	const wanted = FORMAT[extension];
	try {
		// Refuse anything that is not really the kind of picture its name says, and anything huge
		const source = () => sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' });
		const meta = await source().metadata();
		if (!wanted || meta.format !== wanted || !meta.width || !meta.height)
			return { error: `That file is not a real .${extension} picture.` };
		const tiny = Math.max(meta.width, meta.height) <= 256;

		// A picture that is too big for its size is saved again with less detail, up to three times
		let full: { data: Buffer; info: { width: number; height: number } } | undefined;
		for (const quality of tiny ? [100] : [80, 65, 50]) {
			full = await source()
				.rotate()
				.resize({ width: FULL_SIDE, height: FULL_SIDE, fit: 'inside', withoutEnlargement: true })
				.webp(tiny ? { lossless: true } : { quality, effort: 5 })
				.toBuffer({ resolveWithObject: true });
			if (full.data.length <= MAX_STORED_BYTES) break;
		}
		if (!full || full.data.length > MAX_STORED_BYTES)
			return { error: 'That picture is too detailed to make small enough. Try a simpler one.' };

		const result: Optimised = {
			data: new Uint8Array(full.data),
			extension: 'webp',
			contentType: 'image/webp',
			width: full.info.width,
			height: full.info.height
		};
		if (Math.max(full.info.width, full.info.height) > THUMB_SIDE) {
			const small = await source()
				.rotate()
				.resize({ width: THUMB_SIDE, height: THUMB_SIDE, fit: 'inside', withoutEnlargement: true })
				.webp({ quality: 70, effort: 5 })
				.toBuffer({ resolveWithObject: true });
			result.thumb = {
				data: new Uint8Array(small.data),
				width: small.info.width,
				height: small.info.height
			};
		}
		return result;
	} catch {
		return {
			error: `That file is not a real .${extension} picture, or it is too big (over 40 million pixels).`
		};
	}
}
