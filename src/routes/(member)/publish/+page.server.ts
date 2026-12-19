// The Publish screen: where every page stands, and the one place pages are published, together in
// one commit. For the webmaster.
import { error, fail } from '@sveltejs/kit';
import { canCommit, publishBatch, requireWebmaster } from '#lib/server/publish.ts';
import { siteStatus } from '#lib/server/publish-status.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	// Checked here too, because a page's load runs alongside the layout's check, not after it
	if (!locals.user) error(404, 'Not found');
	await requireWebmaster(locals.user.id);
	// Whether the site has a token, so the Publish button can work
	return { ...(await siteStatus()), canCommit: canCommit() };
};

export const actions = {
	// Publishes the chosen pages in one commit to main (see publishBatch). All or nothing.
	publish: async ({ request, locals }) => {
		if (!locals.user) error(404, 'Not found');
		await requireWebmaster(locals.user.id);
		const data = await request.formData();
		const slugs = data.getAll('page').filter((value) => typeof value === 'string');
		const result = await publishBatch(slugs);
		if (!result.ok) return fail(400, { publishError: result.message, problems: result.problems });
		return { published: result.commitUrl, count: result.count };
	}
} satisfies Actions;
