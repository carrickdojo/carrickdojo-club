// What a new project starts with, for each kind. To give a new kind of tool a starting point, add
// it here.
import { blankPixel } from '#lib/pixel.ts';
import type { ProjectKind } from '#lib/projects.ts';
import { STARTER as PYTHON_STARTER } from '#lib/python.ts';
import { STARTER as BEAT_STARTER } from '#lib/beat.ts';
import { STARTER as SONG_STARTER } from '#lib/song.ts';
import { STARTER as SOUND_STARTER } from '#lib/sound-effect.ts';
import { STARTER } from '#lib/webpage.ts';

// `size` is only used by pixel art (the picture's width and height)
export function starterData(kind: ProjectKind, size?: number): object {
	if (kind === 'html') return STARTER;
	if (kind === 'pixel') return blankPixel(size ?? 64);
	if (kind === 'python') return PYTHON_STARTER;
	if (kind === 'sound') return SOUND_STARTER;
	if (kind === 'beat') return BEAT_STARTER;
	if (kind === 'song') return SONG_STARTER;
	return {};
}
