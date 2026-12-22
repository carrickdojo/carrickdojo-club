// The club's rules about awards, in one place. Server code only.
//
// Today the rules are the defaults below. Later the club settings pages will let the committee
// change them, and `getRules` will read them from the database instead. Nothing that asks the
// rules (the award pages, the sidebar) will need to change when that happens.
//
// Not a rule, so not here: nobody can ever award themselves. That is a safeguarding rule, and it is
// written into the award code itself.
import { error } from '@sveltejs/kit';
import type { RoleId } from '#lib/roles.ts';
import { getRoles } from '#lib/server/roles.ts';

export type AwardKind = 'belt' | 'achievement';

export type Rules = {
	// Which roles may give out each kind of award
	awardBelts: RoleId[];
	awardAchievements: RoleId[];
};

const DEFAULTS: Rules = {
	awardBelts: ['mentor', 'technical-mentor'],
	awardAchievements: ['mentor', 'technical-mentor']
};

// The rules as they stand now (it returns a promise because it will read the database later)
export function getRules(): Promise<Rules> {
	return Promise.resolve(DEFAULTS);
}

// Can this member give out awards? Pass a kind to ask about just belts or just achievements.
export async function canAward(userId: string, kind?: AwardKind): Promise<boolean> {
	const [rules, roles] = await Promise.all([getRules(), getRoles(userId)]);
	return rolesCanAward(rules, roles, kind);
}

// The same question for someone whose roles are already known (so the sidebar asks the database
// for roles once, not once for every entry)
export function rolesCanAward(rules: Rules, roles: RoleId[], kind?: AwardKind): boolean {
	const allowed =
		kind === 'belt'
			? rules.awardBelts
			: kind === 'achievement'
				? rules.awardAchievements
				: [...rules.awardBelts, ...rules.awardAchievements];
	return roles.some((role) => allowed.includes(role));
}

// Can this member look after the picture library (add, edit and remove pictures, and manage its
// groups)? Only Image curators. Mentors and technical mentors need the role too. Members never upload.
export async function canManageImages(userId: string): Promise<boolean> {
	return rolesCanManageImages(await getRoles(userId));
}

export const rolesCanManageImages = (roles: RoleId[]): boolean => roles.includes('image-curator');

// Can this member review sounds that members submit to the sound library? Only Sound reviewers
// (given by the webmaster, like the other reviewer roles). Nobody can review their own sound: that
// is checked where the review is saved.
export async function canReviewSounds(userId: string): Promise<boolean> {
	return rolesCanReviewSounds(await getRoles(userId));
}

export const rolesCanReviewSounds = (roles: RoleId[]): boolean => roles.includes('sound-reviewer');

// Can this member look after the sound library (add, edit and remove sounds, manage its groups, and
// look at reported sounds)? Only Sound curators, like the picture library has Image curators.
export async function canManageSounds(userId: string): Promise<boolean> {
	return rolesCanManageSounds(await getRoles(userId));
}

export const rolesCanManageSounds = (roles: RoleId[]): boolean => roles.includes('sound-curator');

// Stops the request with "not found" unless the member may manage the sound library
export async function requireSoundManager(
	user: { id: string } | undefined
): Promise<{ id: string }> {
	if (!user || !(await canManageSounds(user.id))) error(404, 'Not found');
	return user;
}

// Stops the request with "not found" unless the member may review sounds
export async function requireSoundReviewer(
	user: { id: string } | undefined
): Promise<{ id: string }> {
	if (!user || !(await canReviewSounds(user.id))) error(404, 'Not found');
	return user;
}

// Stops the request with "not found" unless the member may manage the picture library
export async function requireImageManager(
	user: { id: string } | undefined
): Promise<{ id: string }> {
	if (!user || !(await canManageImages(user.id))) error(404, 'Not found');
	return user;
}

// Stops the request with "not found" unless the member may give out awards. Every award page and
// action calls this, because a page's load and an action run on their own, not only after the layout.
export async function requireAwarder(
	user: { id: string } | undefined,
	kind?: AwardKind
): Promise<{ id: string }> {
	if (!user || !(await canAward(user.id, kind))) error(404, 'Not found');
	return user;
}
