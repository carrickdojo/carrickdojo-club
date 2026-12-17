// The first step of giving an award: choose the member. Only for people who may award.
import { listMembers } from '#lib/server/members.ts';
import { requireAwarder } from '#lib/server/rules.ts';
import type { PageServerLoad } from './$types';

// A page's own load runs at the same time as the layout's, so it checks the role too
export const load: PageServerLoad = async ({ locals }) => {
	const user = await requireAwarder(locals.user);
	return { members: await listMembers(user.id) };
};
