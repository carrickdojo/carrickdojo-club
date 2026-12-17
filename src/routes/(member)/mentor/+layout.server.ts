// The gate for the mentor tools. Everything inside /mentor is for people who may give out awards,
// so this one check covers every page we add here later. Anyone else sees "not found".
import { requireAwarder } from '#lib/server/rules.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	await requireAwarder(locals.user);
	return {};
};
