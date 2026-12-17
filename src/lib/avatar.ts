// The avatar: which parts a member picked. An avatar is only a few IDs, never an image, so it holds
// nothing personal. Used by the browser (the picker) and the server (saving), so it has no secrets.

// The choices. `id` is what we save. `label` is what the member sees.
export const BODIES = [
	{ id: 'robot', label: 'Robot' },
	{ id: 'blob', label: 'Blob' },
	{ id: 'cat', label: 'Cat' },
	{ id: 'ghost', label: 'Ghost' },
	{ id: 'alien', label: 'Alien' },
	{ id: 'owl', label: 'Owl' }
] as const;

export const COLOURS = [
	{ id: 'orange', label: 'Orange', hex: '#fb923c' },
	{ id: 'red', label: 'Red', hex: '#f87171' },
	{ id: 'yellow', label: 'Yellow', hex: '#facc15' },
	{ id: 'green', label: 'Green', hex: '#4ade80' },
	{ id: 'teal', label: 'Teal', hex: '#2dd4bf' },
	{ id: 'blue', label: 'Blue', hex: '#60a5fa' },
	{ id: 'purple', label: 'Purple', hex: '#a78bfa' },
	{ id: 'pink', label: 'Pink', hex: '#f472b6' }
] as const;

export const HATS = [
	{ id: 'none', label: 'No hat' },
	{ id: 'cap', label: 'Cap' },
	{ id: 'party', label: 'Party hat' },
	{ id: 'crown', label: 'Crown' },
	{ id: 'wizard', label: 'Wizard hat' },
	{ id: 'beanie', label: 'Beanie' }
] as const;

export const FACES = [
	{ id: 'happy', label: 'Happy' },
	{ id: 'cool', label: 'Cool' },
	{ id: 'wink', label: 'Wink' },
	{ id: 'surprised', label: 'Surprised' },
	{ id: 'sleepy', label: 'Sleepy' },
	{ id: 'tongue', label: 'Cheeky' }
] as const;

// An avatar: one choice from each list
export type AvatarConfig = {
	body: (typeof BODIES)[number]['id'];
	colour: (typeof COLOURS)[number]['id'];
	hat: (typeof HATS)[number]['id'];
	face: (typeof FACES)[number]['id'];
};

// What a new member gets
export const DEFAULT_AVATAR: AvatarConfig = {
	body: 'robot',
	colour: 'orange',
	hat: 'none',
	face: 'happy'
};

// Keeps a choice only if it is on the list, otherwise uses the default for that part. The browser
// can send anything, so the server runs every avatar through this before saving it. It also covers
// an empty avatar in the database.
function pick<T extends { id: string }>(list: readonly T[], value: unknown, fallback: T['id']) {
	return list.some((item) => item.id === value) ? (value as T['id']) : fallback;
}

export function cleanAvatar(input: unknown): AvatarConfig {
	const value =
		typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
	return {
		body: pick(BODIES, value.body, DEFAULT_AVATAR.body),
		colour: pick(COLOURS, value.colour, DEFAULT_AVATAR.colour),
		hat: pick(HATS, value.hat, DEFAULT_AVATAR.hat),
		face: pick(FACES, value.face, DEFAULT_AVATAR.face)
	};
}

// A random avatar, for the "Randomise" button
export function randomAvatar(): AvatarConfig {
	const any = <T extends { id: string }>(list: readonly T[]) =>
		list[Math.floor(Math.random() * list.length)].id;
	return cleanAvatar({
		body: any(BODIES),
		colour: any(COLOURS),
		hat: any(HATS),
		face: any(FACES)
	});
}
