// The presentation queue: projects handed in to be shown on the projector, oldest first.
import { requireAwarder } from '#lib/server/rules.ts';
import { listWaiting } from '#lib/server/submissions.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireAwarder(locals.user);
	return { queue: await listWaiting(true) };
};
