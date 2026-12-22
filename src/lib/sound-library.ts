// The club's sound library, modelled on the picture library (src/lib/images.ts): sounds are files in
// a Cloudflare R2 bucket, served from one address (`host` in src/content/library-sounds.json), and
// they have a group, tags, a licence and a credit. Shared by the server (checking and saving) and the
// browser (showing, playing and putting a sound in a page), so it holds no secrets.
//
// Where sounds come from:
// - Sound curators add them directly (Manage sounds), as WAV files.
// - Members make one with the sound effect maker and submit it. A Sound reviewer approves it, sends it
//   back with a note, or turns it down. When it is approved, the site writes the sound as a WAV file
//   into the bucket and it joins the library (see src/lib/server/sound-submissions.ts).
import data from '../content/library-sounds.json';
import { effectSeconds, type EffectParams } from '#lib/sound-effect.ts';
import type { LicenseId } from '#lib/projects.ts';

// The one address the sandbox may load sounds from (sandbox.ts allows this and nothing else).
// Change it in library-sounds.json, in one place.
export const SOUND_HOST: string = data.host;
export const SOUND_CATEGORIES: { id: string; label: string }[] = data.categories;

// (Not `soundUrl`: that name is already the site's own interface sounds in sounds.ts.)
export const librarySoundUrl = (file: string): string => `${SOUND_HOST}/${file}`;

// A library sound lasts at most this long. (The sound effect maker itself allows longer sounds, for
// members who only want to download them.)
export const LIBRARY_MAX_SECONDS = 10;

// The biggest WAV file a curator can upload. Ten seconds of stereo at 44,100 steps is about 1.8 MB.
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

// The whole library may hold this much, like the picture library
export const MAX_LIBRARY_BYTES = 200 * 1024 * 1024;

// How many of a member's sounds can be waiting for a review at once
export const MAX_WAITING = 5;

// The longest note a reviewer can write to a member
export const NOTE_MAX = 300;

// The licences a member can choose for a shared sound. These are placeholders: the club will
// settle the full list of licences later. They are ids from the project licences (LICENSES in
// projects.ts), and both let other people use the sound. (A curator types the licence in words,
// like the picture library.)
export const SOUND_LICENCES: readonly LicenseId[] = ['cc0', 'cc-by'];

export function isSoundLicence(value: unknown): value is LicenseId {
	return SOUND_LICENCES.some((licence) => licence === value);
}

// Where a submission stands
export const SOUND_STATUSES = ['pending', 'approved', 'changes', 'rejected', 'withdrawn'] as const;
export type SoundStatus = (typeof SOUND_STATUSES)[number];

export const STATUS_WORDS: Record<SoundStatus, string> = {
	pending: 'Waiting for a reviewer',
	approved: 'In the library',
	changes: 'Sent back to you',
	rejected: 'Not accepted',
	withdrawn: 'Withdrawn'
};

// What a member sees about a sound they submitted from one project
export type MySubmission = {
	id: string;
	status: SoundStatus;
	licence: string;
	note: string;
};

// A sound as the gallery, the picker and the web page tool need it
export type LibrarySound = {
	id: string;
	title: string;
	// What it sounds like, in words, for people who cannot hear it (also put in the page)
	description: string;
	// The file name in the bucket
	file: string;
	category: string;
	seconds: number;
	licence: string;
	// What to show as the maker: a nickname, a name set by a curator, or "a ninja" (never a real name).
	// Empty when the maker chose no credit.
	credit: string;
	// Words for finding it (lowercase, such as "laser")
	tags: string[];
	// A small picture of the sound: 0 to 100 for each slice of time (see sound-wav.ts)
	peaks: number[];
};

// A sound waiting for review has no file yet: it is only a recipe of numbers, which the reviewer's
// browser plays by making the sound again.
export type WaitingSound = {
	id: string;
	title: string;
	seconds: number;
	licence: string;
	credit: string;
	effect: EffectParams;
};

// What a SoundCard needs to show and play a sound: a library sound has a file, a waiting one a recipe
export type CardSound = Pick<LibrarySound, 'title' | 'seconds' | 'licence' | 'credit'> & {
	file?: string;
	effect?: EffectParams;
	peaks?: number[];
	description?: string;
};

// Why a sound cannot be submitted, or undefined if it can
export function submitProblem(effect: EffectParams): string | undefined {
	const seconds = effectSeconds(effect);
	if (seconds > LIBRARY_MAX_SECONDS)
		return `This sound lasts ${seconds.toFixed(1)} seconds. The library takes sounds of ${LIBRARY_MAX_SECONDS} seconds or less. Make the Hold, Fade out or Echo shorter.`;
	return undefined;
}
