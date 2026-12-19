// Publishing a page, for the webmaster. Server code only.
// `publishPreview` only reads: it says what Publish will commit to git (the page file with
// `published: true` and the approved text, and one line in the review log) and what stops it right
// now. `publishPage` makes that commit to the main branch, with a token that only the webmaster's
// Publish button uses.
import { GITHUB_CONTENT_TOKEN } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { buildInfo } from '#lib/build-info.ts';
import { pageBySlug, reviews as builtReviews, type Page } from '#lib/content.ts';
import { diffLines, type DiffLine } from '#lib/review/diff.ts';
import { withoutFrontMatter } from '#lib/review/markdown.ts';
import { closeDraftPublished, getDraft, type ContentDraft } from '#lib/server/content-draft.ts';
import { currentHash, listReviews } from '#lib/server/doc-review.ts';
import { getRoles } from '#lib/server/roles.ts';
import { fetchAt, readLocal } from '#lib/server/review-source.ts';

export interface PublishPreview {
	// What stops the page from being published now. Empty means it is ready.
	problems: string[];
	// The change to the page file, if it could be worked out
	fileChanges: DiffLine[] | undefined;
	// The lines to add to the review log (src/content/reviews.md), if the log needs a new entry
	logLines: string[] | undefined;
	// Something to tell the webmaster that is not a problem
	notes: string[];
}

// The page file with `published: true` and, if there is a draft, the draft's text below the front
// matter. Returns undefined if the file has no front matter.
function publishedText(text: string, body: string | undefined): string | undefined {
	const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text);
	if (!match) return undefined;
	let frontMatter = match[0];
	if (/^published:.*$/m.test(frontMatter)) {
		frontMatter = frontMatter.replace(/^published:.*$/m, 'published: true');
	} else {
		frontMatter = frontMatter.replace(/\r?\n---\r?\n?$/, '\npublished: true\n---\n');
	}
	return frontMatter + (body ?? text.slice(match[0].length));
}

// A moment as a day in Ireland, written 2026-12-17 (the review log's way of writing a day)
const dublinDay = (date: Date): string =>
	date.toLocaleDateString('en-CA', { timeZone: 'Europe/Dublin' });

/**
 * Works out what publishing the page would do and what stands in the way.
 * @param slug the page's slug
 * @param draft the page's open draft, if it has one
 */
export async function publishPreview(
	slug: string,
	draft: ContentDraft | undefined
): Promise<PublishPreview> {
	try {
		const { problems, fileChanges, logLines, notes } = await work(slug, draft);
		return { problems, fileChanges, logLines, notes };
	} catch {
		return {
			problems: ['The preview could not be worked out just now. Please try again.'],
			fileChanges: undefined,
			logLines: undefined,
			notes: []
		};
	}
}

// The preview, and the texts that Publish would commit
interface Worked extends PublishPreview {
	// The page file as the draft started from it, and as it would be committed
	original: string | undefined;
	after: string | undefined;
}

async function work(slug: string, draft: ContentDraft | undefined): Promise<Worked> {
	const problems: string[] = [];
	const notes: string[] = [];
	const page = pageBySlug(slug);
	if (!page) {
		return {
			problems: ['There is no such page.'],
			fileChanges: undefined,
			logLines: undefined,
			notes,
			original: undefined,
			after: undefined
		};
	}
	if (page.published && !draft) problems.push('The page is already published and has no draft.');

	// The text that would be published: the draft's, or the page as built
	const hash = draft?.fingerprint ?? currentHash(slug);

	// Is there an approval of exactly this text, by the page's approver, and not undone by a
	// later "needs work"? (The same rule as the review queue.)
	const reviews = await listReviews(slug);
	const counted = reviews.filter(
		(review) =>
			review.outcome !== 'needs-work' &&
			(review.role === page.approver || review.role === 'safeguarding-officer')
	);
	const approval = counted.at(-1);
	if (reviews.at(-1)?.outcome === 'needs-work') {
		problems.push('The latest review says the page needs work.');
	} else if (!approval || approval.pageHash !== hash) {
		problems.push(
			`No ${page.approver} review covers this text. It needs a review of ${draft ? 'the draft' : 'the page'} as it is now.`
		);
	}

	// The page file the commit would change
	const local = buildInfo.commitFull === 'local';
	const baseRef = draft ? draft.baseCommit : local ? undefined : buildInfo.commitFull;
	let original: string | undefined;
	if (local) original = await readLocal(page.file);
	else if (baseRef) original = await fetchAt(baseRef, page.file);
	if (original === undefined) {
		problems.push('The page file could not be fetched from GitHub just now.');
	} else if (!local && draft) {
		// The file in git must not have changed since the draft was started, or the commit would
		// overwrite that change
		const latest = await fetchAt('main', page.file);
		if (latest !== undefined && withoutFrontMatter(latest) !== withoutFrontMatter(original)) {
			problems.push('The page text in git has changed since this draft was started.');
		}
	}

	let fileChanges: DiffLine[] | undefined;
	let after: string | undefined;
	if (original !== undefined) {
		after = publishedText(original, draft?.body);
		if (after === undefined) problems.push('The page file has no front matter.');
		else if (after === original) notes.push('The page file would not change.');
		else fileChanges = diffLines(original, after);
	}

	// The line for the review log, unless the log the site was built from already has it
	let logLines: string[] | undefined;
	if (approval && hash && approval.pageHash === hash) {
		const day = dublinDay(approval.reviewedAt);
		const inLog = builtReviews.some(
			(review) =>
				review.page === slug &&
				review.date === day &&
				review.role === approval.role &&
				review.outcome === approval.outcome &&
				review.hash === hash
		);
		if (inLog) notes.push('The review log already has this approval.');
		else {
			logLines = [
				`  - page: ${slug}`,
				`    date: '${day}'`,
				`    role: ${approval.role}`,
				`    outcome: ${approval.outcome}`,
				`    hash: ${hash}`
			];
		}
	}
	return { problems, fileChanges, logLines, notes, original, after };
}

// Is this member the webmaster? The Publish screen and the Publish button are only for them.
export async function isWebmaster(userId: string): Promise<boolean> {
	return (await getRoles(userId)).includes('webmaster');
}

// Stops the request with "not found" unless the member is the webmaster
export async function requireWebmaster(userId: string): Promise<void> {
	if (!(await isWebmaster(userId))) error(404, 'Not found');
}

// Whether the site has a token to commit with. Without one, Publish only previews.
export const canCommit = (): boolean => Boolean(GITHUB_CONTENT_TOKEN);

// Publish may only write Markdown pages in the content folder. The token can write anywhere in the
// repository (GitHub can't limit a token to a folder), so this check keeps the site from ever
// asking for more. It does not protect against a leaked token: GitHub's own rules do that.
export function isContentPath(path: string): boolean {
	return /^src\/content\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.md$/.test(
		path
	);
}

export type PublishResult =
	| { ok: true; commitUrl: string; count: number }
	| { ok: false; message: string; problems: string[] };

const REPO = 'carrickdojo/carrickdojo-club';
const LOG_FILE = 'src/content/reviews.md';

// A refusal from GitHub. It holds only the status, never the token or anything we sent.
class GitHubError extends Error {
	constructor(readonly status: number) {
		super(`GitHub answered ${status}`);
	}
}

// One call to GitHub's API with the token. `accept` asks for the file's own text when it is raw.
async function github(
	method: string,
	path: string,
	body?: object,
	accept = 'application/vnd.github+json'
): Promise<Response> {
	const response = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${GITHUB_CONTENT_TOKEN}`,
			Accept: accept,
			'X-GitHub-Api-Version': '2022-11-28',
			'User-Agent': 'carrickdojo-club',
			...(body ? { 'Content-Type': 'application/json' } : {})
		},
		body: body ? JSON.stringify(body) : undefined,
		signal: AbortSignal.timeout(15_000)
	});
	if (!response.ok) throw new GitHubError(response.status);
	return response;
}

// A text value inside a JSON answer, such as `sha('object', 'sha')`, or undefined if it is not there
function textAt(value: unknown, ...keys: string[]): string | undefined {
	let found = value;
	for (const key of keys) {
		if (typeof found !== 'object' || found === null) return undefined;
		found = (found as Record<string, unknown>)[key];
	}
	return typeof found === 'string' ? found : undefined;
}

// A file as it is at one commit
async function fileAt(file: string, commit: string): Promise<string> {
	const path = file.split('/').map(encodeURIComponent).join('/');
	const response = await github(
		'GET',
		`/contents/${path}?ref=${commit}`,
		undefined,
		'application/vnd.github.raw+json'
	);
	return response.text();
}

/**
 * The review log with the new lines added at the end of its list, or the same text if they are
 * already there. Returns undefined if the log's front matter is not as expected.
 */
export function addToLog(log: string, lines: string[]): string | undefined {
	const added = lines.join('\n');
	if (log.includes(added)) return log;
	const match = /^(---\r?\n[\s\S]*?)(\r?\n---\r?\n)/.exec(log);
	if (!match) return undefined;
	return `${match[1]}\n${added}${log.slice(match[1].length)}`;
}

// The most pages one batch may hold
const MAX_BATCH = 50;

/**
 * Publishes pages together: ONE commit to the main branch with every page file (`published: true`
 * and the approved text) and the review log lines, so the site is deployed once. Every page is
 * checked again first, against the latest main branch. If any page fails, nothing is written, and
 * the result says which pages and why. The commit is also refused if main moved while it worked.
 * @param slugs the slugs of the pages to publish
 */
export async function publishBatch(slugs: string[]): Promise<PublishResult> {
	const fail = (message: string, problems: string[] = []): PublishResult => ({
		ok: false,
		message,
		problems
	});
	if (!GITHUB_CONTENT_TOKEN)
		return fail('Publishing is not set up: GITHUB_CONTENT_TOKEN is missing.');
	if (buildInfo.commitFull === 'local') {
		return fail('Publishing works only on the live site, where the commit is known.');
	}
	const chosen = [...new Set(slugs)];
	if (chosen.length === 0) return fail('No pages were chosen.');
	if (chosen.length > MAX_BATCH) return fail(`Please publish at most ${MAX_BATCH} pages at once.`);
	try {
		// Check every page. Nothing is written unless all of them pass.
		const ready: { page: Page; draft: ContentDraft | undefined; worked: Worked }[] = [];
		const problems: string[] = [];
		for (const slug of chosen) {
			const page = pageBySlug(slug);
			if (!page) {
				problems.push(`${slug}: there is no such page.`);
				continue;
			}
			const draft = await getDraft(slug);
			const worked = await work(slug, draft);
			if (
				worked.problems.length === 0 &&
				(worked.original === undefined || worked.after === undefined)
			) {
				worked.problems.push('There is nothing to publish.');
			}
			for (const problem of worked.problems) problems.push(`${page.title}: ${problem}`);
			if (worked.problems.length === 0) ready.push({ page, draft, worked });
		}
		if (problems.length > 0)
			return fail('Nothing was published, because some pages can not be.', problems);

		// The latest main branch: its commit and its tree
		const head = textAt(await (await github('GET', '/git/ref/heads/main')).json(), 'object', 'sha');
		if (!head) return fail('GitHub did not say where the main branch is.');
		const tree = textAt(await (await github('GET', `/git/commits/${head}`)).json(), 'tree', 'sha');
		if (!tree) return fail('GitHub did not say what the main branch holds.');

		// Each page file in git must be exactly what its draft started from, and every path must be
		// a Markdown page in the content folder
		const files: { path: string; content: string }[] = [];
		for (const { page, worked } of ready) {
			if (!isContentPath(page.file)) {
				problems.push(
					`${page.title}: publishing only writes Markdown pages in the content folder.`
				);
			} else if ((await fileAt(page.file, head)) !== worked.original) {
				problems.push(
					`${page.title}: the page file in git has changed since this draft was started.`
				);
			} else if (worked.after !== undefined) {
				files.push({ path: page.file, content: worked.after });
			}
		}
		if (problems.length > 0)
			return fail('Nothing was published, because some pages can not be.', problems);

		// The review log gets every page's line, once
		if (!isContentPath(LOG_FILE)) return fail('The review log path is not allowed.');
		const log = await fileAt(LOG_FILE, head);
		let nextLog: string | undefined = log;
		for (const { worked } of ready) {
			if (worked.logLines && nextLog !== undefined) nextLog = addToLog(nextLog, worked.logLines);
		}
		if (nextLog === undefined) return fail('The review log is not in the expected shape.');
		if (nextLog !== log) files.push({ path: LOG_FILE, content: nextLog });

		const newTree = textAt(
			await (
				await github('POST', '/git/trees', {
					base_tree: tree,
					tree: files.map((file) => ({ ...file, mode: '100644', type: 'blob' }))
				})
			).json(),
			'sha'
		);
		if (!newTree) return fail('GitHub did not make the new tree.');
		const title =
			ready.length === 1 ? `Publish ${ready[0]?.page.slug}` : `Publish ${ready.length} pages`;
		const commit = textAt(
			await (
				await github('POST', '/git/commits', {
					message: `${title}\n\n${ready.map((item) => `- ${item.page.slug}`).join('\n')}\n\nPublished from the Publish screen.`,
					tree: newTree,
					parents: [head]
				})
			).json(),
			'sha'
		);
		if (!commit) return fail('GitHub did not make the commit.');
		// Not forced: if main has moved on since we read it, GitHub refuses and nothing changes
		await github('PATCH', '/git/refs/heads/main', { sha: commit, force: false });
		for (const { draft } of ready) if (draft) await closeDraftPublished(draft.id);
		return {
			ok: true,
			commitUrl: `https://github.com/${REPO}/commit/${commit}`,
			count: ready.length
		};
	} catch (caught) {
		if (caught instanceof GitHubError) {
			return fail(
				`GitHub refused (status ${caught.status}). Check the token and the main branch settings, then try again.`
			);
		}
		return fail('Publishing failed just now. Nothing was changed. Please try again.');
	}
}
