// The motion settings: for each part of the site that moves, whether it moves. A member chooses
// for each one separately. "system" (the default) follows the browser's own "reduce motion"
// setting, "always" moves even when the browser asks for less, and "never" keeps it still.
// Used by the browser and the server, so it has no secrets.

export const MOTION_ASPECTS = [
	{ id: 'avatars', label: 'Animated avatars', help: 'Pixel art avatars that move.' },
	{
		id: 'sionna',
		label: 'Sionna the robot',
		help: 'The robot who runs along the bottom of the page.'
	},
	{
		id: 'cards',
		label: 'Achievement cards',
		help: 'Cards that lean towards your pointer and shine.'
	},
	{
		id: 'celebrations',
		label: 'Achievement celebrations',
		help: 'The full-screen reveal when you earn an achievement. If this is off, you get a small message instead.'
	},
	{
		id: 'stats',
		label: 'My stats charts',
		help: 'Rings and bars that fill, numbers that count up, and the pop of the outcome map.'
	},
	{
		id: 'screens',
		label: 'Sliding panels',
		help: 'Pages that slide in with a coloured bar, panels that slide in from the side, and small movements when you press things.'
	}
] as const;

export type MotionAspect = (typeof MOTION_ASPECTS)[number]['id'];
export type MotionChoice = 'system' | 'always' | 'never';
export type Motion = Record<MotionAspect, MotionChoice>;

export const MOTION_CHOICES: { id: MotionChoice; label: string }[] = [
	{ id: 'system', label: 'Follow my browser' },
	{ id: 'always', label: 'Always move' },
	{ id: 'never', label: 'Never move' }
];

export const DEFAULT_MOTION: Motion = {
	avatars: 'system',
	sionna: 'system',
	cards: 'system',
	celebrations: 'system',
	stats: 'system',
	screens: 'system'
};

const isChoice = (value: unknown): value is MotionChoice =>
	value === 'system' || value === 'always' || value === 'never';

// Makes anything into valid settings: unknown aspects are dropped and bad choices become "system"
export function cleanMotion(value: unknown): Motion {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const out = { ...DEFAULT_MOTION };
	for (const { id } of MOTION_ASPECTS) {
		const wanted = input[id];
		if (isChoice(wanted)) out[id] = wanted;
	}
	return out;
}

// May this part move? `reduced` is whether the browser asked for less motion.
export const motionAllowed = (choice: MotionChoice, reduced: boolean): boolean =>
	choice === 'always' || (choice === 'system' && !reduced);
