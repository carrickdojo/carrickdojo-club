// The My stats page: how much of the Leaving Certificate Computer Science outcomes a member has
// covered. Only their own evidence is read, and nothing here lists another member's. Only runs while
// accounts are on (see hooks.server.ts).
import { redirect } from '@sveltejs/kit';
import { getEvidence } from '#lib/server/outcomes.ts';
import { computeStats } from '#lib/stats.ts';
import type { PageServerLoad } from './$types';

// The layout already sends people who aren't signed in away, but a page's own load runs at the
// same time as the layout's, so it checks too before it asks the database for anything.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/signin');
	return { stats: computeStats(await getEvidence(locals.user.id)) };
};
