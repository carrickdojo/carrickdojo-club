// The projects members have handed in for an achievement or a belt, oldest first. The mentor gate in
// the layout covers this page; the load checks the role too, because it runs at the same time.
import { requireAwarder } from '#lib/server/rules.ts';
import { listWaiting } from '#lib/server/submissions.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireAwarder(locals.user);
	return { waiting: await listWaiting(false) };
};
