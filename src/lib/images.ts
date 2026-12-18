// The picture library for the web page tool, read from src/content/images.json. The pictures
// themselves are stored on Cloudflare R2 and served from one address (`host` in that file), and
// the master copies are kept there, not in this repository. The browser and the server both use this,
// so it holds no secrets. The build stops if an entry is wrong (see scripts/check-content.mjs).
import data from '../content/images.json';

export type LibraryImage = {
	id: string;
	title: string;
	// What the picture shows, for people who cannot see it. It is put into the page as the alt text.
	alt: string;
	// The file name in the bucket
	file: string;
	category: string;
	width: number;
	height: number;
	licence: string;
	credit: string;
	// Words for finding it (lowercase, such as "robot")
	tags: string[];
	// A small copy for lists, if the picture is big enough to need one. Without it the picture itself
	// is the small copy (SVG drawings and tiny pictures).
	thumb?: string;
	thumbWidth?: number;
	thumbHeight?: number;
};

// The one address the sandbox may load pictures from (the Content Security Policy in sandbox.ts
// allows this and nothing else). Change it in images.json, in one place.
export const IMAGE_HOST: string = data.host;
export const IMAGE_CATEGORIES: { id: string; label: string }[] = data.categories;
export const IMAGES = data.images as LibraryImage[];

export const imageUrl = (file: string): string => `${IMAGE_HOST}/${file}`;

// The small copy to show in lists and galleries (far fewer bytes than the full picture)
export const thumbUrl = (image: LibraryImage): string => imageUrl(image.thumb ?? image.file);

// The size to show a picture at: its own shape, with the longest side at most `longest`
function fit(width: number, height: number, longest: number): { width: number; height: number } {
	const scale = Math.min(1, longest / Math.max(width, height));
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale))
	};
}

// How big a picture goes into a page: small (for most pages) or large. A small one uses the small
// copy, so the page loads fast. SVG drawings are the same file either way, only drawn bigger.
export type PictureSize = 'small' | 'large';

// The tag that is put into a member's page. The size is a starting point, they can change it.
export function imageTag(image: LibraryImage, size: PictureSize = 'small'): string {
	const useThumb = size === 'small' && image.thumb !== undefined;
	const file = useThumb ? image.thumb! : image.file;
	const longest = size === 'small' ? 200 : 600;
	const shown = useThumb
		? fit(image.thumbWidth ?? image.width, image.thumbHeight ?? image.height, longest)
		: fit(
				image.width,
				image.height,
				size === 'small' && image.file.endsWith('.svg') ? 160 : longest
			);
	return `<img src="${imageUrl(file)}" alt="${image.alt}" width="${shown.width}" height="${shown.height}">`;
}
