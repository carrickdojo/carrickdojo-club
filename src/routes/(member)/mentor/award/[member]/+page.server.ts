// The second step of giving an award: choose a belt or an achievement for one member. Only for
// people who may award. Nobody can award themselves, whatever their roles.
import { error, fail } from '@sveltejs/kit';
import { ACHIEVEMENTS, findAchievement } from '#lib/achievements.ts';
import { BELTS, isBelt } from '#lib/belts.ts';
import { formText } from '#lib/server/helpers.ts';
import { awardAchievement, getAchievements } from '#lib/server/achievements.ts';
import { awardBelt, getBelts } from '#lib/server/belts.ts';
import { getMember } from '#lib/server/members.ts';
import { requireAwarder, type AwardKind } from '#lib/server/rules.ts';
import type { Actions, PageServerLoad } from './$types';

// Checks who is asking and who the award is for. Returns both, or stops the request.
async function check(
	locals: App.Locals,
	memberId: string,
	kind?: AwardKind
): Promise<{ by: { id: string }; member: NonNullable<Awaited<ReturnType<typeof getMember>>> }> {
	const by = await requireAwarder(locals.user, kind);
	if (memberId === by.id) error(403, 'You cannot give an award to yourself.');
	const member = await getMember(memberId);
	if (!member) error(404, 'Not found');
	return { by, member };
}

export const load: PageServerLoad = async ({ locals, params }) => {
	const { member } = await check(locals, params.member);
	const held = await getBelts(member.id);
	const unlocked = (await getAchievements(member.id)).map((entry) => entry.id);
	return {
		member,
		belts: held,
		// What can still be given: the belts they don't hold, and the achievements not yet unlocked
		beltChoices: BELTS.filter((belt) => !held.includes(belt.id)).map((belt) => ({
			id: belt.id,
			label: belt.label
		})),
		achievementChoices: ACHIEVEMENTS.filter((a) => !unlocked.includes(a.id)).map((a) => ({
			id: a.id,
			title: a.title,
			category: a.category
		}))
	};
};

export const actions = {
	belt: async ({ request, locals, params }) => {
		const { by, member } = await check(locals, params.member, 'belt');
		const belt = formText(await request.formData(), 'belt');
		if (!isBelt(belt)) return fail(400, { error: 'Please choose a belt.' });

		const given = await awardBelt(member.id, belt, by.id);
		if (!given) return fail(400, { error: `${member.nickname} already has that belt.` });
		return { awarded: `Gave ${member.nickname} the ${belt} belt.` };
	},

	achievement: async ({ request, locals, params }) => {
		const { by, member } = await check(locals, params.member, 'achievement');
		const id = formText(await request.formData(), 'achievement');
		const achievement = findAchievement(id);
		if (!achievement) return fail(400, { error: 'Please choose an achievement.' });

		const given = await awardAchievement(member.id, achievement.id, by.id);
		if (!given) return fail(400, { error: `${member.nickname} already has that achievement.` });
		return { awarded: `Gave ${member.nickname} the achievement "${achievement.title}".` };
	}
} satisfies Actions;
