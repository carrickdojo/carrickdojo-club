// The gate for the Publish screen. Everything inside /publish is for the webmaster, so this one
// check covers every page we add here later. Anyone else sees "not found".
import { error } from '@sveltejs/kit';
import { requireWebmaster } from '#lib/server/publish.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) error(404, 'Not found');
	await requireWebmaster(locals.user.id);
	return {};
};
