// The achievements a mentor can award, read from src/content/achievements.json. The server and the
// browser both use this, so it holds no secrets. To add an achievement, add an entry to that file.
// The build stops if an entry is wrong (see scripts/check-content.mjs).
import data from '../content/achievements.json';
import { IMAGES, imageUrl, thumbUrl } from '#lib/images.ts';

export type Achievement = {
	id: string;
	title: string;
	description: string;
	category: string;
	icon: string;
	// One of the ids in src/lib/rarity.ts. Without it, the achievement is common.
	rarity?: string;
	// The picture on the card: a built-in library picture (`library`: its id) or a picture a curator
	// added (`file`: its file name, with `alt`). Without it, or if it does not load, the line icon is drawn.
	art?: { library?: string; file?: string; alt?: string };
	secret?: boolean;
	// Given by the site on its own when a member does something (see `awardAuto`), not by a mentor
	auto?: string;
	// The Leaving Certificate Computer Science outcomes it covers, as tags such as "lc-cs-2027:2.19"
	// (see src/lib/outcomes.ts). Without it, the achievement counts towards no outcome.
	outcomes?: string[];
};

export const CATEGORIES: { id: string; label: string }[] = data.categories;
export const ACHIEVEMENTS: Achievement[] = data.achievements;

// The achievement with this ID, or undefined if it is not on the list
export function findAchievement(id: string): Achievement | undefined {
	return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}

// The picture for an achievement's card: where to load it and what to say about it. Undefined if it
// has none (or names a picture that is not in the library), so the card draws the line icon.
export function artOf(achievement: Achievement): { src: string; alt: string } | undefined {
	const art = achievement.art;
	if (art?.library) {
		const image = IMAGES.find((item) => item.id === art.library);
		return image ? { src: thumbUrl(image), alt: image.alt } : undefined;
	}
	if (art?.file) return { src: imageUrl(art.file), alt: art.alt ?? '' };
	return undefined;
}

// A card opened big on the achievements pages (AchievementInspect): which one, whether it is earned,
// its number, the card in the grid it flew from (and flies back to, if it came from one) and when it
// was earned
export type InspectTarget = {
	achievement: Achievement;
	held: boolean;
	number: number;
	source?: HTMLElement;
	awardedAt?: string;
	// A newly earned achievement: it drops in face down and is revealed with a fanfare
	reveal?: boolean;
};

// What AchievementBurst offers to the component that holds it (a type here, because the linter cannot
// read types out of .svelte files)
export type Burster = { fire: (count: number, reach?: number) => Promise<void> };
