// The achievements a mentor can award, read from src/content/achievements.json. The server and the
// browser both use this, so it holds no secrets. To add an achievement, add an entry to that file.
// The build stops if an entry is wrong (see scripts/check-content.mjs).
import data from '../content/achievements.json';

export type Achievement = {
	id: string;
	title: string;
	description: string;
	category: string;
	icon: string;
	secret?: boolean;
	// Given by the site on its own when a member does something (see `awardAuto`), not by a mentor
	auto?: string;
};

export const CATEGORIES: { id: string; label: string }[] = data.categories;
export const ACHIEVEMENTS: Achievement[] = data.achievements;

// The achievement with this ID, or undefined if it is not on the list
export function findAchievement(id: string): Achievement | undefined {
	return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}
