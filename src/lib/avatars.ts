// The rules for pixel art avatars, shared by the browser and the server. A pixel avatar is a small
// picture the member drew in the pixel art tool and saved as an avatar. It is never an uploaded file.
import { PIXEL_SIZES, parsePixel, type PixelData } from '#lib/pixel.ts';

// How many pixel avatars a member can keep
export const MAX_AVATARS = 50;
// The sizes an avatar can be (always square). Bigger ones look too busy at avatar sizes.
export const AVATAR_SIZES: readonly number[] = PIXEL_SIZES.filter((size) => size <= 64);
// The shortest time a frame of an avatar may be shown. Faster flashing can harm people who are
// sensitive to it, so the site never allows it.
export const MIN_FRAME_MS = 100;

// Checks that something is a picture that may be an avatar. Returns it tidied, or undefined.
export function parseAvatarData(value: unknown): PixelData | undefined {
	const picture = parsePixel(value);
	if (!picture || picture.w !== picture.h || !AVATAR_SIZES.includes(picture.w)) return undefined;
	if (picture.frames.some((frame) => frame.ms < MIN_FRAME_MS)) return undefined;
	// An avatar is only ever the flat picture: layers (hidden ones too) are not kept
	return {
		w: picture.w,
		h: picture.h,
		palette: picture.palette,
		frames: picture.frames.map((frame) => ({ pixels: frame.pixels, ms: frame.ms }))
	};
}

// Where a pixel avatar's picture comes from (the site draws it as a PNG)
export const avatarFile = (id: string, moving = false): string => `${id}.${moving ? 'gif' : 'png'}`;
