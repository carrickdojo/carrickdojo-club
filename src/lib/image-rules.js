// The rules for library pictures, in one place. Plain JavaScript (not TypeScript) so that both the
// site and the build check (`scripts/check-content.mjs`) can use it. It holds no secrets.

// The most a single picture may be, and the most the whole library may hold
export const MAX_IMAGE_BYTES = 300 * 1024;
export const MAX_LIBRARY_BYTES = 200 * 1024 * 1024;

// The most a member of staff may send in one upload (Vercel allows about 4.5 MB for a whole request),
// and the most one stored picture may be after we have made it smaller
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_STORED_BYTES = 700 * 1024;

// The file endings an upload may have. Pictures other than SVG are always saved again as WebP.
export const UPLOAD_EXTENSIONS = ['svg', 'webp', 'png', 'jpg', 'jpeg'];

// The longest side of a saved picture, and of its thumbnail (pictures smaller than the thumbnail
// size do not get one, they are small already)
export const FULL_SIDE = 1600;
export const THUMB_SIDE = 320;

// The file types we accept, by extension, and the type the browser is told when it asks for one
export const IMAGE_TYPES = {
	svg: 'image/svg+xml',
	webp: 'image/webp',
	png: 'image/png'
};

// True if an SVG has nothing that could run code or load something from outside: no scripts, no
// `<foreignObject>`, no embedded or linked pictures (`<image>`, `<use>`), no `on...=` handlers, no
// `javascript:` and no links or `url()` that point outside the file itself (`#something` is fine).
/** @param {string} svg */
export function isSafeSvg(svg) {
	return !/<script|<foreignObject|<image\b|<use\b|\son[a-z]+\s*=|javascript:|(?:href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)|@import/i.test(
		svg
	);
}

// Reads the size of a picture from its first bytes, and also checks that it really is the type
// its name says (a file named .png that is not a PNG is refused). Returns undefined if it is not
// a good picture. SVG needs a `viewBox` (or a width and height) so we know its shape.
/**
 * @param {Uint8Array} bytes
 * @param {'svg' | 'webp' | 'png'} type
 * @returns {{ width: number, height: number } | undefined}
 */
export function readImage(bytes, type) {
	const at = (/** @type {number} */ i) => bytes[i] ?? 0;
	if (type === 'png') {
		const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
		if (bytes.length < 24 || signature.some((value, i) => at(i) !== value)) return undefined;
		const width = ((at(16) << 24) | (at(17) << 16) | (at(18) << 8) | at(19)) >>> 0;
		const height = ((at(20) << 24) | (at(21) << 16) | (at(22) << 8) | at(23)) >>> 0;
		return sized(width, height);
	}
	if (type === 'webp') {
		const text = (/** @type {number} */ from) =>
			String.fromCharCode(at(from), at(from + 1), at(from + 2), at(from + 3));
		if (bytes.length < 30 || text(0) !== 'RIFF' || text(8) !== 'WEBP') return undefined;
		const chunk = text(12);
		if (chunk === 'VP8 ') {
			// Lossy: a start code, then 14 bits each for width and height
			if (at(23) !== 0x9d || at(24) !== 0x01 || at(25) !== 0x2a) return undefined;
			return sized((at(26) | (at(27) << 8)) & 0x3fff, (at(28) | (at(29) << 8)) & 0x3fff);
		}
		if (chunk === 'VP8L') {
			// Lossless: a signature byte, then 14 bits each (stored minus one)
			if (at(20) !== 0x2f) return undefined;
			const width = 1 + (at(21) | ((at(22) & 0x3f) << 8));
			const height = 1 + ((at(22) >> 6) | (at(23) << 2) | ((at(24) & 0x0f) << 10));
			return sized(width, height);
		}
		if (chunk === 'VP8X') {
			// Extended: 24 bits each (stored minus one)
			const width = 1 + (at(24) | (at(25) << 8) | (at(26) << 16));
			const height = 1 + (at(27) | (at(28) << 8) | (at(29) << 16));
			return sized(width, height);
		}
		return undefined;
	}
	// SVG: it must be text that opens an <svg> element, and be safe
	const svg = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
	const tag = svg.match(/<svg\b[^>]*>/i)?.[0];
	if (!tag || !isSafeSvg(svg)) return undefined;
	const box = tag.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
	if (box) return sized(Number(box[1]), Number(box[2]), 1e9);
	const width = tag.match(/\swidth\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1];
	const height = tag.match(/\sheight\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1];
	return width && height ? sized(Number(width), Number(height), 1e9) : undefined;
}

// A size is good if both sides are real numbers from 1 up to `most` (pixels for a picture; an SVG's
// own units can be much bigger, as only its shape matters)
/**
 * @param {number} width
 * @param {number} height
 * @param {number} [most]
 */
function sized(width, height, most = 20000) {
	const good = (/** @type {number} */ n) => Number.isFinite(n) && n > 0 && n <= most;
	return good(width) && good(height) ? { width, height } : undefined;
}

// The size to put in the `<img>` tag: the picture's own shape, with the longest side at most 160,
// so a big picture does not fill the page. Members can change it in their code.
/**
 * @param {number} width
 * @param {number} height
 */
export function displaySize(width, height) {
	const scale = Math.min(1, 160 / Math.max(width, height));
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale))
	};
}

// Turns what was typed into the tags box ("Robot, space ship  blue") into a clean list: lowercase,
// letters, digits and dashes only (spaces inside a tag become dashes if the tag was typed with
// commas), 2 to 20 characters each, no repeats, at most 10. Commas, semicolons and new lines
// separate tags; if there are none of those, spaces do.
/** @param {string} text */
export function cleanTags(text) {
	const parts = /[,;\n]/.test(text) ? text.split(/[,;\n]/) : text.split(/\s+/);
	/** @type {string[]} */
	const tags = [];
	for (const part of parts) {
		const tag = part
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
		if (tag.length >= 2 && tag.length <= 20 && !tags.includes(tag)) tags.push(tag);
		if (tags.length === 10) break;
	}
	return tags;
}

// Makes an SVG a little smaller by taking out what a browser does not need: the XML line, the
// DOCTYPE, comments and the white space between tags. It does not change how the picture looks.
/** @param {string} svg */
export function tidySvg(svg) {
	return svg
		.replace(/<\?xml[\s\S]*?\?>/gi, '')
		.replace(/<!DOCTYPE[\s\S]*?>/gi, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/>\s+</g, '><')
		.trim();
}
