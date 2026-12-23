// What a member's project is, in words both the server and the browser need. It holds no secrets.
// A project is anything a member makes on the site and saves: a web page, a pixel picture, and so on.

// The kinds of project. To add a kind (a new tool), add a line here. The database stores only the
// `id`, so no migration is needed. (The blog is a separate system, so it is not here.)
export const PROJECT_KINDS = [
	{ id: 'html', label: 'Web page (HTML and CSS)' },
	{ id: 'pixel', label: 'Pixel art' },
	{ id: 'sprite', label: 'Sprite animation' },
	{ id: 'python', label: 'Python' },
	{ id: 'sound', label: 'Sound effect' },
	{ id: 'beat', label: 'Beat' },
	{ id: 'song', label: 'Song' },
	{ id: 'blocks', label: 'Blocks' }
] as const;

// The cards on the New project panel: one for each kind. `ready` kinds have a tool; the others are
// shown greyed out, as "coming soon". `icon` is a name the page turns into a picture.
export const KIND_CARDS: {
	id: ProjectKind;
	label: string;
	blurb: string;
	icon: 'globe' | 'palette' | 'film' | 'terminal' | 'puzzle' | 'volume';
	ready: boolean;
}[] = [
	{
		id: 'html',
		label: 'Web page',
		blurb: 'Build a page with HTML, CSS and JavaScript.',
		icon: 'globe',
		ready: true
	},
	{
		id: 'pixel',
		label: 'Pixel art',
		blurb: 'Draw pictures, animations and avatars.',
		icon: 'palette',
		ready: true
	},
	{
		id: 'sprite',
		label: 'Sprite animation',
		blurb: 'Make characters that move.',
		icon: 'film',
		ready: false
	},
	{
		id: 'python',
		label: 'Python',
		blurb: 'Write programs in Python.',
		icon: 'terminal',
		ready: true
	},
	{
		id: 'sound',
		label: 'Sound effect',
		blurb: 'Make beeps, lasers and explosions.',
		icon: 'volume',
		ready: true
	},
	{
		id: 'beat',
		label: 'Beat maker',
		blurb: 'Click a grid to make drum beats and tunes.',
		icon: 'volume',
		ready: true
	},
	{
		id: 'song',
		label: 'Song Maker',
		blurb: 'Build a whole song from drums and instruments on a timeline.',
		icon: 'volume',
		ready: true
	},
	{
		id: 'blocks',
		label: 'Blocks',
		blurb: 'Snap blocks together to code.',
		icon: 'puzzle',
		ready: false
	}
];

export type ProjectKind = (typeof PROJECT_KINDS)[number]['id'];

// True if the text is the ID of a kind on our list
export function isProjectKind(value: unknown): value is ProjectKind {
	return PROJECT_KINDS.some((kind) => kind.id === value);
}

// The words to show for a kind, such as 'Pixel art'
export function kindLabel(id: string): string {
	return PROJECT_KINDS.find((kind) => kind.id === id)?.label ?? id;
}

// The limits. (Club rules, so they will move to the club settings pages later.)
// How many projects one member can have, and how big one project can be (in bytes, as text).
export const MAX_PROJECTS = 50;
export const MAX_PROJECT_BYTES = 256 * 1024;
export const TITLE_MAX = 60;

// Checks a title. Returns a message for the person, or null if it is fine.
export function checkProjectTitle(title: string): string | null {
	if (!title.trim()) return 'Please give your project a title.';
	if (title.trim().length > TITLE_MAX) return `Please keep the title to ${TITLE_MAX} letters.`;
	return null;
}

// True if a project's content, written as JSON, is more than a project may hold
export function dataTooBig(data: object): boolean {
	return new TextEncoder().encode(JSON.stringify(data)).length > MAX_PROJECT_BYTES;
}

// The licences a member can give a project. The member chooses, which is part of learning about
// sharing work. `unset` is the starting point: nothing chosen yet. `url` is a page explaining it.
export const LICENSES = [
	{ id: 'unset', label: 'Not chosen yet', url: '' },
	{ id: 'all-rights', label: 'All rights reserved', url: '' },
	{
		id: 'cc0',
		label: 'CC0 (public domain)',
		url: 'https://creativecommons.org/publicdomain/zero/1.0/'
	},
	{ id: 'cc-by', label: 'CC BY', url: 'https://creativecommons.org/licenses/by/4.0/' },
	{ id: 'cc-by-sa', label: 'CC BY-SA', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
	{ id: 'cc-by-nc', label: 'CC BY-NC', url: 'https://creativecommons.org/licenses/by-nc/4.0/' }
] as const;

export type LicenseId = (typeof LICENSES)[number]['id'];

export function isLicense(value: unknown): value is LicenseId {
	return LICENSES.some((license) => license.id === value);
}

// The details of a licence, or the "not chosen" one if the ID is not on the list
export function licenseInfo(id: string): { id: string; label: string; url: string } {
	return LICENSES.find((license) => license.id === id) ?? LICENSES[0];
}
