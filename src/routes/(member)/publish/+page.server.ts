// The Publish screen: where every page stands, and the one place pages are published, together in
// one commit. For the webmaster.
import { error } from '@sveltejs/kit';
import { canCommit, checkBatch, publishBatch, requireWebmaster } from '#lib/server/publish.ts';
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
	// Runs every check and GitHub read for the ticked pages, and writes nothing (see checkBatch)
	check: async ({ request, locals }) => {
		if (!locals.user) error(404, 'Not found');
		await requireWebmaster(locals.user.id);
		const result = await checkBatch(await chosenPages(request));
		return { result, wrote: false };
	},
	// Publishes the ticked pages in one commit to main (see publishBatch). All or nothing.
	publish: async ({ request, locals }) => {
		if (!locals.user) error(404, 'Not found');
		await requireWebmaster(locals.user.id);
		const result = await publishBatch(await chosenPages(request));
		return { result, wrote: true };
	}
} satisfies Actions;

// The slugs of the ticked pages
async function chosenPages(request: Request): Promise<string[]> {
	const data = await request.formData();
	return data.getAll('page').filter((value) => typeof value === 'string');
}
