// Reads from the WordPress CMS (cms.carrickdojo.com). Kept in lib/server so it only runs on the
// server, never in a child's browser.
import { error } from '@sveltejs/kit';
import { CMS_URL } from '$app/env/private';

// Every WordPress request goes through here. Files in lib/server can never reach the browser.
// `T` is the shape of the data we expect back. `fetch` is passed in, so the page's own fetch
// is used, and the request gives up after 8 seconds instead of hanging.
export async function cmsGet<T>(fetch: typeof globalThis.fetch, path: string): Promise<T> {
	const response = await fetch(`${CMS_URL}${path}`, {
		headers: { Accept: 'application/json' },
		signal: AbortSignal.timeout(8000)
	});

	if (response.status === 404) error(404, 'Not found');

	// Any other failure: log it for the webmaster, and show a plain message to the reader
	if (!response.ok) {
		console.error(`CMS request ${path} failed: ${response.status}`);
		error(502, 'The CMS is unavailable right now');
	}

	return response.json() as Promise<T>;
}
