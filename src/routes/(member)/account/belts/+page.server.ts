// The belts page: the belts you hold. Only runs while accounts are on (see hooks.server.ts).
import { redirect } from '@sveltejs/kit';
import { getBelts } from '#lib/server/belts.ts';
import type { PageServerLoad } from './$types';

// The layout already sends people who aren't signed in away, but a page's own load runs at the
// same time as the layout's, so it checks too before it asks the database for anything.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/account/signin');
	return { belts: await getBelts(locals.user.id) };
};
