// The gate for the staff pages. Everything inside /staff is for Champions and Safeguarding Officers,
// so this one check covers every page we add here later. Anyone else sees "not found".
import { requireStaff } from '#lib/server/avatars.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	await requireStaff(locals.user);
	return {};
};
