// How rare an achievement is: common, uncommon, rare, epic or legendary, in the usual game colours.
// An achievement's `rarity` in src/content/achievements.json is one of these ids (no `rarity` means
// common). The name is always shown as text too, so the colour is never the only clue.
// The class names are written out in full so Tailwind can find them.
export type Rarity = {
	id: string;
	label: string;
	// The colour of the name and the picture, and of the edge of the card
	text: string;
	border: string;
	// The frame of a card, the gem in its corner, and the glow around it
	frame: string;
	gem: string;
	glow: string;
	// The colour at the top of a card, fading to the page colour
	tint: string;
	// How many pieces fly out when a card is clicked, and the sounds (IDs in src/content/sounds.json):
	// one when the pointer comes onto the card (only the rarer ones have it) and one for the click
	burst: number;
	hoverSound?: string;
	popSound: string;
	// The fanfare when a card is earned (see AchievementInspect)
	fanfare: string;
};

export const RARITIES: Rarity[] = [
	{
		id: 'common',
		label: 'Common',
		text: 'text-stone-600 dark:text-stone-300',
		border: 'border-l-stone-400',
		frame: 'border-stone-400',
		gem: 'bg-stone-400',
		glow: 'shadow-stone-400/20',
		tint: 'from-stone-400/20',
		burst: 8,
		popSound: 'pop-small',
		fanfare: 'fanfare-common'
	},
	{
		id: 'uncommon',
		label: 'Uncommon',
		text: 'text-green-700 dark:text-green-400',
		border: 'border-l-green-500',
		frame: 'border-green-500',
		gem: 'bg-green-500',
		glow: 'shadow-green-500/30',
		tint: 'from-green-500/25',
		burst: 14,
		popSound: 'pop-small',
		fanfare: 'fanfare-uncommon'
	},
	{
		id: 'rare',
		label: 'Rare',
		text: 'text-blue-700 dark:text-blue-400',
		border: 'border-l-blue-500',
		frame: 'border-blue-500',
		gem: 'bg-blue-500',
		glow: 'shadow-blue-500/40',
		tint: 'from-blue-500/30',
		burst: 22,
		hoverSound: 'shimmer-rare',
		popSound: 'pop-rare',
		fanfare: 'fanfare-rare'
	},
	{
		id: 'epic',
		label: 'Epic',
		text: 'text-purple-700 dark:text-purple-400',
		border: 'border-l-purple-500',
		frame: 'border-purple-500',
		gem: 'bg-purple-500',
		glow: 'shadow-purple-500/50',
		tint: 'from-purple-500/35',
		burst: 34,
		hoverSound: 'shimmer-epic',
		popSound: 'pop-epic',
		fanfare: 'fanfare-epic'
	},
	{
		id: 'legendary',
		label: 'Legendary',
		text: 'text-orange-700 dark:text-amber-400',
		border: 'border-l-amber-500',
		frame: 'border-amber-400',
		gem: 'bg-amber-400',
		glow: 'shadow-amber-400/60',
		tint: 'from-amber-400/40',
		burst: 52,
		hoverSound: 'shimmer-legendary',
		popSound: 'pop-legendary',
		fanfare: 'fanfare-legendary'
	}
];

const COMMON = RARITIES[0];

// The rarity with this id. Anything else (or none) counts as common.
export function findRarity(id: string | undefined): Rarity {
	return RARITIES.find((rarity) => rarity.id === id) ?? COMMON;
}
