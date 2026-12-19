// The text of a page for the review screen. Pages that are not published have no text on the live
// site (the build leaves it out on purpose), so a reviewer's screen fetches the page's source from
// our public GitHub repository at the commit the site was built from, and works out what changed
// since the last review from the earlier commit. Nothing here is kept in the build. On a laptop
// (no commit) the page is read from the local folder instead. Server code only.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildInfo } from '#lib/build-info.ts';
import { diffLines, type DiffLine } from '#lib/review/diff.ts';
import { renderBody, renderMarkdown, withoutFrontMatter } from '#lib/review/markdown.ts';
import type { ContentDraft } from '#lib/server/content-draft.ts';

const RAW = 'https://raw.githubusercontent.com/carrickdojo/carrickdojo-club';
// Pages are short. This stops an odd file filling the screen.
const MAX_CHARS = 400_000;
const isCommit = (ref: string) => /^[0-9a-f]{7,40}$/.test(ref);

// The file as it was at a commit (or on a branch), or undefined if it can't be fetched
export async function fetchAt(ref: string, file: string): Promise<string | undefined> {
	try {
		const response = await fetch(`${RAW}/${ref}/${file}`, { signal: AbortSignal.timeout(6000) });
		return response.ok ? (await response.text()).slice(0, MAX_CHARS) : undefined;
	} catch {
		return undefined;
	}
}

// The file in the folder the site is running from (a laptop only)
export async function readLocal(file: string): Promise<string | undefined> {
	try {
		return (await readFile(join(process.cwd(), file), 'utf8')).slice(0, MAX_CHARS);
	} catch {
		return undefined;
	}
}

export interface ReviewDocument {
	// The page as HTML, or undefined if its text could not be fetched
	html: string | undefined;
	// The text below the front matter, for the Edit tab. Undefined if it could not be fetched, or
	// if it is not the text of the build (then the page can't be edited from here).
	body: string | undefined;
	// Says where the text came from when that is not the build's own commit, or why it is missing
	sourceNote: string | undefined;
	// The changes since the last review, or undefined with `diffNote` saying why not
	diff: DiffLine[] | undefined;
	diffNote: string | undefined;
}

// The page's open draft, and what it changes compared with the text the draft was started from
async function draftDocument(
	file: string,
	draft: ContentDraft,
	local: boolean
): Promise<ReviewDocument> {
	const saved = draft.updatedAt.toLocaleDateString('en-IE', {
		timeZone: 'Europe/Dublin',
		dateStyle: 'long'
	});
	const sourceNote = `Showing the draft saved on ${saved}. It is not on the live site yet, and your review covers this draft.`;
	const html = renderBody(draft.body);
	let diff: DiffLine[] | undefined;
	let diffNote: string | undefined;
	if (local) {
		diffNote = 'Changes are shown on the live site, where the commits are known.';
	} else if (!draft.baseCommit || !isCommit(draft.baseCommit)) {
		diffNote = 'The text this draft started from is not known, so its changes cannot be shown.';
	} else {
		const earlier = await fetchAt(draft.baseCommit, file);
		if (earlier === undefined) diffNote = 'The earlier version could not be fetched just now.';
		else {
			const before = withoutFrontMatter(earlier);
			if (before.replaceAll('\r\n', '\n').trim() === draft.body.replaceAll('\r\n', '\n').trim()) {
				diffNote = 'The draft has the same text as the page it started from.';
			} else {
				diff = diffLines(before, draft.body);
				if (!diff) diffNote = 'The page is too big to compare here.';
			}
		}
	}
	return { html, body: draft.body, sourceNote, diff, diffNote };
}

/**
 * Gets the page's text and the changes since the last review.
 * @param file the page's file in the repository, such as `src/content/docs/start-here/welcome.md`
 * @param beforeCommit the commit of the last review that counted, if there was one
 * @param draft the page's open draft, if it has one. Its text is shown in place of the built page,
 *   and the changes are those since the commit the draft was started from.
 */
export async function reviewDocument(
	file: string,
	beforeCommit: string | undefined,
	draft?: ContentDraft
): Promise<ReviewDocument> {
	const local = buildInfo.commitFull === 'local';
	if (draft) return draftDocument(file, draft, local);
	let text: string | undefined;
	let sourceNote: string | undefined;
	if (local) {
		text = await readLocal(file);
	} else {
		text = isCommit(buildInfo.commitFull) ? await fetchAt(buildInfo.commitFull, file) : undefined;
		if (text === undefined) {
			text = await fetchAt('main', file);
			if (text !== undefined) sourceNote = 'Showing the latest text on GitHub (the main branch).';
		}
	}
	if (text === undefined) {
		return {
			html: undefined,
			body: undefined,
			sourceNote: 'The page text could not be fetched just now. Use the GitHub link instead.',
			diff: undefined,
			diffNote: undefined
		};
	}

	let diff: DiffLine[] | undefined;
	let diffNote: string | undefined;
	if (!beforeCommit) {
		diffNote = 'This page has not been reviewed before, so all of it is new to a reviewer.';
	} else if (local) {
		diffNote = 'Changes are shown on the live site, where the commits are known.';
	} else if (!isCommit(beforeCommit)) {
		diffNote = 'The earlier version could not be found.';
	} else {
		const earlier = await fetchAt(beforeCommit, file);
		if (earlier === undefined) diffNote = 'The earlier version could not be fetched just now.';
		else if (earlier === text) diffNote = 'Nothing has changed since the last review.';
		else {
			diff = diffLines(earlier, text);
			if (!diff) diffNote = 'The page is too big to compare here. Use the GitHub link.';
		}
	}
	// Text taken from the main branch is not the text of this build, so it is not offered for editing
	const body = sourceNote ? undefined : withoutFrontMatter(text).replaceAll('\r\n', '\n');
	return { html: renderMarkdown(text), body, sourceNote, diff, diffNote };
}
