// Downloads everything we hold about the signed-in member's typing: /typing/export?format=json (the
// default) or ?format=csv (a spreadsheet with one line for each session). Only the member's own data
// is ever sent. Like every member page it is never cached (see hooks.server.ts). Only runs while
// accounts are on.
import { error } from '@sveltejs/kit';
import { exportAll, sessionsToCsv } from '#lib/server/typing.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) error(401, 'Please sign in.');
	const data = await exportAll(locals.user.id);
	const csv = url.searchParams.get('format') === 'csv';
	const body = csv ? sessionsToCsv(data.sessions) : JSON.stringify(data, null, 2);
	return new Response(body, {
		headers: {
			'Content-Type': csv ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
			'Content-Disposition': `attachment; filename="my-typing-stats.${csv ? 'csv' : 'json'}"`
		}
	});
};
