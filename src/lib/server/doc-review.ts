// Reviews of docs pages, kept in the database. A person with the right role checks a page and the
// review is saved with a fingerprint of the page, so a later edit is noticed. Server code only.
// Nothing here changes what the site publishes: that is still `published` in the page's front
// matter, committed by a person.
import { error } from '@sveltejs/kit';
import hashes from 'virtual:page-hashes';
import { getPool } from '#lib/server/db.ts';
import { getRoles } from '#lib/server/roles.ts';
import { buildInfo } from '#lib/build-info.ts';
import { pageDetails } from '#lib/review/fields.ts';
import { getDraft, openDraftFingerprints, type ContentDraft } from '#lib/server/content-draft.ts';
import { OUTCOMES, ROLES as REVIEW_ROLES } from '#lib/content-schema.ts';
import {
	allPages,
	pageBySlug,
	reviews as builtReviews,
	REVIEW_DAYS,
	type Page
} from '#lib/content.ts';
import type { RoleId } from '#lib/roles.ts';

export type ReviewOutcome = (typeof OUTCOMES)[number];

// The kind of approver a review counts as: 'mentor', 'safeguarding-officer', 'translator', or 'ninja' (old log only)
export type ReviewRole = (typeof REVIEW_ROLES)[number];

// One saved review
export interface DocReview {
	page: string;
	// The page's fingerprint when it was reviewed. Undefined for reviews imported from the old log.
	pageHash: string | undefined;
	role: ReviewRole;
	outcome: ReviewOutcome;
	note: string | undefined;
	reviewedAt: Date;
	// The commit the site was built from when it was reviewed, if known
	commit: string | undefined;
	// True if the page has not changed since. Undefined when the review has no fingerprint.
	current: boolean | undefined;
}

// The fingerprint of the page as it is now, or undefined if there is no such page
export function currentHash(slug: string): string | undefined {
	const page = pageBySlug(slug);
	return page ? hashes[page.file] : undefined;
}

// Can a member with these roles review this page? A Safeguarding Officer can review any page. A
// Reviewer can review the pages that a mentor approves. A Translator can review the pages that a
// translator approves, but only in their own language (the role translator-ga for a page whose
// language is ga). Nobody else can, ninjas included.
function mayReview(roles: RoleId[], page: Page): boolean {
	if (roles.includes('safeguarding-officer')) return true;
	if (page.approver === 'translator')
		return roles.some((role) => role === `translator-${page.language}`);
	return page.approver === 'mentor' && roles.includes('reviewer');
}

// Can this member review this page?
export async function canReview(userId: string, page: Page): Promise<boolean> {
	return mayReview(await getRoles(userId), page);
}

// Can this member open the review pages at all? This decides who sees the Review entry in the
// sidebar. The webmaster can, to publish pages, but can only review a page if a reviewer role allows it.
export async function canReviewAny(userId: string): Promise<boolean> {
	return rolesCanReview(await getRoles(userId));
}

// The same question for someone whose roles are already known
export function rolesCanReview(roles: RoleId[]): boolean {
	return (
		roles.includes('webmaster') ||
		roles.includes('safeguarding-officer') ||
		roles.includes('reviewer') ||
		roles.some((role) => role.startsWith('translator-'))
	);
}

// Stops the request with "not found" unless the member can review pages. Every review page calls
// this, because a page's load and an action run on their own, not only after the layout.
export async function requireReviewer(user: { id: string } | undefined): Promise<{ id: string }> {
	if (!user || !(await canReviewAny(user.id))) error(404, 'Not found');
	return user;
}

// Saves a review. Returns 'no-page' for a slug that is not a page, 'not-allowed' if the member may
// not review it, 'changed' if the text is not the text the reviewer was shown, and 'saved'
// otherwise. The caller shows a "not found" page for the first two.
// The review covers the page's open draft if it has one, and the page as built if not.
// `seen` is the fingerprint of the text the reviewer read. It stops a review from covering text
// that was edited, or a new build, while the reviewer was reading.
export async function recordReview(
	userId: string,
	slug: string,
	outcome: ReviewOutcome,
	note: string | undefined,
	seen: string
): Promise<'saved' | 'no-page' | 'not-allowed' | 'changed'> {
	const page = pageBySlug(slug);
	const draft = await getDraft(slug);
	const hash = draft?.fingerprint ?? currentHash(slug);
	if (!page || !hash) return 'no-page';
	if (!(await canReview(userId, page))) return 'not-allowed';
	if (seen !== hash) return 'changed';

	// The review counts as the role it was made under: a Safeguarding Officer's review of any page
	// counts as theirs, a Translator's as a translator's, a Reviewer's as a mentor's.
	const roles = await getRoles(userId);
	const role = roles.includes('safeguarding-officer')
		? 'safeguarding-officer'
		: page.approver === 'translator'
			? 'translator'
			: 'mentor';

	// On a laptop the commit is 'local', which is no use to anyone, so it is not kept. A review of a
	// draft has no commit, because the draft's text is not in any commit yet.
	const commit = draft || buildInfo.commitFull === 'local' ? null : buildInfo.commitFull;
	await getPool().query(
		`insert into doc_review (page, page_hash, role, outcome, note, reviewer_id, commit, draft_id)
		 values ($1, $2, $3, $4, $5, $6, $7, $8)`,
		[slug, hash, role, outcome, note?.trim() || null, userId, commit, draft?.id ?? null]
	);
	return 'saved';
}

// Every review of a page, newest last
export async function listReviews(slug: string): Promise<DocReview[]> {
	const now = (await getDraft(slug))?.fingerprint ?? currentHash(slug);
	const { rows } = await getPool().query<{
		page: string;
		page_hash: string | null;
		role: ReviewRole;
		outcome: ReviewOutcome;
		note: string | null;
		reviewed_at: Date;
		commit: string | null;
	}>(
		`select page, page_hash, role, outcome, note, reviewed_at, commit
		 from doc_review where page = $1 order by reviewed_at, id`,
		[slug]
	);
	return rows.map((row) => ({
		page: row.page,
		pageHash: row.page_hash ?? undefined,
		role: row.role,
		outcome: row.outcome,
		note: row.note ?? undefined,
		reviewedAt: row.reviewed_at,
		commit: row.commit ?? undefined,
		current: row.page_hash === null ? undefined : row.page_hash === now
	}));
}

// Why a page is in the queue, from most to least urgent:
//   never        no review counts yet
//   needs-work   the latest review said the page needs work
//   edited       the text has changed since the last review that counted
//   overdue      the last review is older than the page's volatility allows
//   due-soon     it falls due within 30 days
export type QueueState = 'never' | 'needs-work' | 'edited' | 'overdue' | 'due-soon';

const QUEUE_ORDER: QueueState[] = ['never', 'needs-work', 'edited', 'overdue', 'due-soon'];
const DAY_MS = 24 * 60 * 60 * 1000;

// One page in the queue. It holds only what the list shows, never the page's text.
export interface QueueItem {
	slug: string;
	area: string;
	// The name in the page's address (see pageInfo)
	name: string;
	title: string;
	approver: Page['approver'];
	published: boolean;
	state: QueueState;
	// The day of the last review that counted, as 2026-12-17, if there is one
	reviewedOn: string | undefined;
	// The day the page falls due for review again, if it has been reviewed
	dueOn: string | undefined;
}

// A page with an approval that the site doesn't show yet, because it isn't in the review log the
// site was built from. The webmaster's next export, commit and build will make it count.
export interface PendingItem {
	slug: string;
	title: string;
	// The day of the approval, as 2026-12-17
	reviewedOn: string;
}

// A moment as a day in Ireland, written 2026-12-17 (the log's way of writing a day)
const dublinDay = (date: Date): string =>
	date.toLocaleDateString('en-CA', { timeZone: 'Europe/Dublin' });

// Where one page stands: what the review queue and the Publish screen show for it
export interface PageStatus {
	page: Page;
	// Why the page is in the review queue, or undefined if it is fresh
	state: QueueState | undefined;
	// The day of the last review that counted, and the day the page falls due again
	reviewedOn: string | undefined;
	dueOn: string | undefined;
	// A review by the page's approver covers the text as it is now (the draft's text, if the page has
	// an open draft), and no later review says the page needs work
	approved: boolean;
	hasDraft: boolean;
	// The day of an approval that counts now, but the site's own log doesn't have it yet
	pendingLogOn: string | undefined;
}

// Where every page stands, in the order of `allPages`. A review counts if it did not find the page
// in need of work and was made as the page's approver or by a Safeguarding Officer.
export async function pageStatuses(): Promise<PageStatus[]> {
	// A page with an open draft is compared by the draft's fingerprint, not the build's
	const drafts = await openDraftFingerprints();
	const hashNow = (slug: string) => drafts[slug] ?? currentHash(slug);
	const { rows } = await getPool().query<{
		page: string;
		page_hash: string | null;
		role: ReviewRole;
		outcome: ReviewOutcome;
		reviewed_at: Date;
	}>('select page, page_hash, role, outcome, reviewed_at from doc_review order by reviewed_at, id');

	// The reviews of each page, oldest first
	const byPage = new Map<string, typeof rows>();
	for (const row of rows) byPage.set(row.page, [...(byPage.get(row.page) ?? []), row]);

	const now = Date.now();
	return allPages.map((page) => {
		const own = byPage.get(page.slug) ?? [];
		const counted = own.filter(
			(review) =>
				review.outcome !== 'needs-work' &&
				(review.role === page.approver || review.role === 'safeguarding-officer')
		);
		const last = counted.at(-1);
		const dueAt = last && last.reviewed_at.getTime() + REVIEW_DAYS[page.volatility] * DAY_MS;

		let state: QueueState | undefined;
		if (!last) state = own.at(-1)?.outcome === 'needs-work' ? 'needs-work' : 'never';
		else if (own.at(-1)?.outcome === 'needs-work') state = 'needs-work';
		else if (last.page_hash !== null && last.page_hash !== hashNow(page.slug)) state = 'edited';
		else if (dueAt !== undefined && dueAt < now) state = 'overdue';
		else if (dueAt !== undefined && dueAt - now <= 30 * DAY_MS) state = 'due-soon';

		// An approval that counts now, but the site's own log doesn't have it yet
		const pageNow = hashNow(page.slug);
		let pendingLogOn: string | undefined;
		if (last && (last.page_hash === null || last.page_hash === pageNow) && state !== 'needs-work') {
			const day = dublinDay(last.reviewed_at);
			const built = builtReviews.some(
				(review) =>
					review.page === page.slug &&
					review.date === day &&
					review.role === last.role &&
					review.outcome === last.outcome &&
					review.hash === (last.page_hash ?? undefined)
			);
			if (!built) pendingLogOn = day;
		}

		return {
			page,
			state,
			reviewedOn: last?.reviewed_at.toISOString().slice(0, 10),
			dueOn: dueAt === undefined ? undefined : new Date(dueAt).toISOString().slice(0, 10),
			approved:
				last !== undefined && own.at(-1)?.outcome !== 'needs-work' && last.page_hash === pageNow,
			hasDraft: page.slug in drafts,
			pendingLogOn
		};
	});
}

// The pages this member can review that need a review now or soon, most urgent first, and the
// approvals still waiting for a rebuild. Pages that are fresh, or deprecated, are left out.
export async function reviewQueue(
	userId: string
): Promise<{ items: QueueItem[]; pending: PendingItem[] }> {
	const roles = await getRoles(userId);
	const items: QueueItem[] = [];
	const pending: PendingItem[] = [];
	for (const status of await pageStatuses()) {
		const { page } = status;
		if (page.status === 'deprecated' || !mayReview(roles, page)) continue;
		if (status.pendingLogOn) {
			pending.push({ slug: page.slug, title: page.title, reviewedOn: status.pendingLogOn });
		}
		if (!status.state) continue;
		items.push({
			slug: page.slug,
			area: page.area,
			name: page.name,
			title: page.title,
			approver: page.approver,
			published: page.published,
			state: status.state,
			reviewedOn: status.reviewedOn,
			dueOn: status.dueOn
		});
	}
	items.sort(
		(a, b) =>
			QUEUE_ORDER.indexOf(a.state) - QUEUE_ORDER.indexOf(b.state) || a.slug.localeCompare(b.slug)
	);
	return { items, pending };
}

const REPO = 'https://github.com/carrickdojo/carrickdojo-club';

// Everything the review screen needs about one page: the page, its reviews, and links to read it.
// A page that isn't published has no text on the live site, so the links go to the file on GitHub
// at the commit the site was built from, which is the text the review will cover. Returns
// undefined if there is no such page or the member may not review it.
export async function reviewScreen(userId: string, slug: string, draft: ContentDraft | undefined) {
	const page = pageBySlug(slug);
	if (!page) return undefined;
	// A reviewer can review and edit the page. The webmaster can open it to publish it.
	const roles = await getRoles(userId);
	const mayReviewIt = mayReview(roles, page);
	const canPublish = roles.includes('webmaster');
	if (!mayReviewIt && !canPublish) return undefined;

	const reviews = await listReviews(slug);
	// The last review that counted and was made on a known commit: what a reviewer should compare to
	const before = reviews.findLast((review) => review.outcome !== 'needs-work' && review.commit);
	const commit = buildInfo.commitFull === 'local' ? undefined : buildInfo.commitFull;
	return {
		slug: page.slug,
		area: page.area,
		name: page.name,
		title: page.title,
		approver: page.approver,
		published: page.published,
		reviews,
		// Whether this member may review and edit the page, and whether they may publish it
		mayReview: mayReviewIt,
		canPublish,
		// The fingerprint of the text the reviewer is shown. The review form sends it back, so a
		// review can't cover text that changed in the meantime.
		fingerprint: draft?.fingerprint ?? currentHash(slug),
		// When the page's open draft was last saved, if it has one (the review then covers the draft)
		draftSavedAt: draft?.updatedAt,
		// Every front-matter setting, for the read-only Details tab
		details: pageDetails(page),
		// The page's file in the repository, and the commit of the last review that counted
		file: page.file,
		beforeCommit: before?.commit,
		// Links to GitHub. They are empty on a laptop, where the commit is not known.
		source: commit ? `${REPO}/blob/${commit}/${page.file}` : undefined,
		history: commit ? `${REPO}/commits/${commit}/${page.file}` : undefined,
		compare:
			commit && before?.commit && before.commit !== commit
				? `${REPO}/compare/${before.commit}...${commit}`
				: undefined
	};
}
