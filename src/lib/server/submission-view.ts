// Turns a handed-in project's saved copy into what the page needs to show it: the picture for
// pixel art, or the page's code for a web page. Anything damaged shows as nothing rather than failing.
import { error } from '@sveltejs/kit';
import { parsePixel } from '#lib/pixel.ts';
import { buildPage, cleanWebPage } from '#lib/webpage.ts';
import { getSubmission } from '#lib/server/submissions.ts';

export async function loadSubmissionView(id: string) {
	const submission = await getSubmission(id);
	if (!submission) error(404, 'Not found');
	const { data, ...rest } = submission;
	return {
		submission: rest,
		pixel: submission.kind === 'pixel' ? (parsePixel(data) ?? null) : null,
		code: submission.kind === 'html' ? buildPage(cleanWebPage(data)).code : null
	};
}
