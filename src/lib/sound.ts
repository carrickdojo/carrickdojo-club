// The sound settings: a master volume and, for each part of the site that makes sound, on or off.
// A member chooses each one separately. Sound is not tied to the motion settings: someone who wants
// less movement can still hear a fanfare, and the other way round. Used by the browser and the server,
// so it has no secrets.

export const SOUND_ASPECTS = [
	{
		id: 'cards',
		label: 'Achievement card sounds',
		help: 'Shimmers when you point at a rare card, and pops when you open one.'
	},
	{
		id: 'fanfare',
		label: 'Achievement fanfares',
		help: 'A fanfare when you earn an achievement. The rarer it is, the bigger the fanfare.'
	},
	{
		id: 'menus',
		label: 'Menu sounds',
		help: 'A soft tick when you press an item in the menu bar or the sidebar.'
	},
	{
		id: 'stats',
		label: 'My stats sounds',
		help: 'A tick when you press an outcome, and a chime when a topic or strand is complete.'
	}
] as const;

export type SoundAspect = (typeof SOUND_ASPECTS)[number]['id'];
export type SoundChoice = 'on' | 'off';
export type SoundSettings = { volume: number } & Record<SoundAspect, SoundChoice>;

export const DEFAULT_SOUND: SoundSettings = {
	volume: 60,
	cards: 'on',
	fanfare: 'on',
	stats: 'on',
	menus: 'on'
};

// Makes anything into valid settings: unknown names are dropped, a bad volume becomes the default
// and a bad choice becomes "on" (the default)
export function cleanSound(value: unknown): SoundSettings {
	const input =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const out = { ...DEFAULT_SOUND };
	const volume = Number(input.volume);
	if (Number.isFinite(volume)) out.volume = Math.min(100, Math.max(0, Math.round(volume)));
	for (const { id } of SOUND_ASPECTS) {
		const wanted = input[id];
		if (wanted === 'on' || wanted === 'off') out[id] = wanted;
	}
	return out;
}
