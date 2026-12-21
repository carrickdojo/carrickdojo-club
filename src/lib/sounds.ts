// The sound library: every sound the site can play, listed in src/content/sounds.json (like the
// picture library in images.ts). For now the files are in static/sounds/ and are Ogg files; the
// library can move to its own host later by changing `host` in the JSON, in one place.
import data from '../content/sounds.json';

export type LibrarySound = {
	id: string;
	file: string;
	title: string;
	category: string;
	// Seconds
	duration: number;
	licence: string;
	credit: string;
	tags: string[];
};

export const SOUND_HOST: string = data.host;
export const SOUND_CATEGORIES: { id: string; label: string }[] = data.categories;
export const SOUNDS = data.sounds as LibrarySound[];

export const soundUrl = (file: string): string => `${SOUND_HOST}/${file}`;

export const findSound = (id: string): LibrarySound | undefined =>
	SOUNDS.find((sound) => sound.id === id);
