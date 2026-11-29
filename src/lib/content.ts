import { collections } from '../content/collections';
import { sections } from '../content/docs/sections';
import { tags } from '../content/docs/tags';
import { tracks } from '../content/docs/tracks';
import { collectionMetadata } from '#lib/collections.ts';
import { buildInfo } from '#lib/build-info.ts';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// How quickly a page goes out of date: CSS basics hardly ever, SvelteKit often
const VOLATILITIES = ['low', 'medium', 'high'] as const;
// Only a person can make a page 'reviewed', by adding a review to src/content/reviews.md
const STATUSES = ['draft', 'needs-review', 'reviewed', 'deprecated'] as const;
const OUTCOMES = ['ok', 'updated', 'needs-work'] as const;
const ROLES = ['mentor', 'ninja'] as const;

// How many days a review stays fresh, by volatility
const REVIEW_DAYS = { low: 365, medium: 183, high: 92 } as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KEYS = [
	'title',
	'description',
	'order',
	'level',
	'volatility',
	'status',
	'tags',
	'icon',
	'tracks',
	'created',
	'updated',
	'revisions',
	'appliesTo',
	'assisted',
	'related',
	'replacedBy'
];

export interface ContentMeta {
	title: string;
	description?: string;
	order?: number;
	level?: (typeof LEVELS)[number];
	// Defaults: volatility 'medium', status 'needs-review'
	volatility: (typeof VOLATILITIES)[number];
	status: (typeof STATUSES)[number];
	// Dates as 'YYYY-MM-DD'. Fill them in with `npm run docs:dates`.
	created?: string;
	updated?: string;
	// How many times the page has been changed. Fill it in with `npm run docs:dates`.
	revisions?: number;
	tags?: string[];
	icon?: string;
	// The tool this page is written against, e.g. 'sveltekit', and its version as 'major.minor'
	// e.g. '3.2'. The page is flagged when the version in use moves on.
	tracks?: string;
	appliesTo?: string;
	// True if AI helped write the page
	assisted?: boolean;
	// Other pages to link to, as slugs like 'how-it-works/polls'
	related?: string[];
	// For a deprecated page: the slug of the page that replaces it
	replacedBy?: string;
}

export interface Review {
	page: string;
	date: string;
	role: (typeof ROLES)[number];
	reviewer?: string;
	outcome: (typeof OUTCOMES)[number];
	note?: string;
}

function fail(slug: string, message: string): never {
	throw new Error(`Doc "${slug}": ${message}`);
}

// Problems in the review log are reported, never fatal: they must not stop the site building
function warn(message: string): void {
	if (import.meta.env.SSR) console.warn(`docs: ${message}`);
}

function text(slug: string, name: string, value: unknown): string | undefined {
	if (value === undefined) return undefined;
	if (typeof value !== 'string' || value === '') fail(slug, `${name} must be some text`);
	return value;
}

function oneOf<T extends string>(
	slug: string,
	name: string,
	value: unknown,
	allowed: readonly T[]
): T {
	const match = allowed.find((item) => item === value);
	if (match === undefined) fail(slug, `${name} must be one of: ${allowed.join(', ')}`);
	return match;
}

/**
 * Checks a page's front matter. A mistake stops the build, rather than breaking the live site.
 */
function parseDoc(slug: string, meta: unknown): ContentMeta {
	if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) {
		fail(slug, 'missing front matter');
	}
	const record = meta as Record<string, unknown>;

	const unknownKey = Object.keys(record).find((key) => !KEYS.includes(key));
	if (unknownKey) fail(slug, `unknown front matter "${unknownKey}" (a typo?)`);

	const title = text(slug, 'title', record.title);
	if (!title) fail(slug, 'needs a title');

	if (record.order !== undefined && typeof record.order !== 'number') {
		fail(slug, 'order must be a number');
	}

	let pageTags: string[] | undefined;
	if (record.tags !== undefined) {
		const known = tags.map((tag) => tag.slug);
		const list = record.tags;
		if (!Array.isArray(list)) fail(slug, 'tags must be a list');
		pageTags = list.map((tag: unknown) => {
			if (typeof tag !== 'string' || !known.some((slugName) => slugName === tag)) {
				fail(slug, `unknown tag "${String(tag)}" (add it to tags.ts, or fix the spelling)`);
			}
			return tag;
		});
		if (new Set(pageTags).size !== pageTags.length) fail(slug, 'a tag is listed twice');
	}

	let track: string | undefined;
	if (record.tracks !== undefined) {
		const found = tracks.find((item) => item.slug === record.tracks);
		if (!found) {
			fail(slug, `tracks must be one of: ${tracks.map((item) => item.slug).join(', ')}`);
		}
		track = found.slug;
	}

	let appliesTo: string | undefined;
	if (record.appliesTo !== undefined) {
		if (typeof record.appliesTo === 'string' && /^\d+\.\d+$/.test(record.appliesTo)) {
			appliesTo = record.appliesTo;
		} else {
			warn(`"${slug}" appliesTo must be a quoted version like '3.2', so it was ignored`);
		}
	}
	if (track && !appliesTo) warn(`"${slug}" has tracks but no appliesTo version`);
	if (appliesTo && !track) warn(`"${slug}" has appliesTo but no tracks`);

	if (record.assisted !== undefined && typeof record.assisted !== 'boolean') {
		fail(slug, 'assisted must be true or false');
	}

	let related: string[] | undefined;
	if (record.related !== undefined) {
		const list = record.related;
		if (!Array.isArray(list)) fail(slug, 'related must be a list of page slugs');
		related = list.map((item: unknown) => {
			if (typeof item !== 'string' || item === '') fail(slug, 'related must be page slugs');
			return item;
		});
	}

	const level = record.level === undefined ? undefined : oneOf(slug, 'level', record.level, LEVELS);

	// Dates never stop the build: a bad or missing one is reported and left out
	const date = (name: 'created' | 'updated'): string | undefined => {
		const value = record[name];
		if (typeof value === 'string' && DATE.test(value) && !Number.isNaN(Date.parse(value))) {
			return value;
		}
		warn(`"${slug}" has no ${name} date (run: npm run docs:dates)`);
		return undefined;
	};
	const created = date('created');
	const updated = date('updated');
	if (created && updated && updated < created) {
		warn(`"${slug}" says it was updated before it was created`);
	}

	// Like the dates, a bad revisions count never stops the build
	let revisions: number | undefined;
	if (record.revisions !== undefined) {
		if (Number.isInteger(record.revisions) && (record.revisions as number) > 0) {
			revisions = record.revisions as number;
		} else {
			warn(`"${slug}" has a bad revisions count (run: npm run docs:dates)`);
		}
	}

	return {
		title,
		description: text(slug, 'description', record.description),
		order: record.order,
		level,
		volatility:
			record.volatility === undefined
				? 'medium'
				: oneOf(slug, 'volatility', record.volatility, VOLATILITIES),
		status:
			record.status === undefined ? 'needs-review' : oneOf(slug, 'status', record.status, STATUSES),
		created,
		updated,
		revisions,
		tags: pageTags,
		icon: text(slug, 'icon', record.icon),
		tracks: track,
		appliesTo,
		assisted: record.assisted,
		related,
		replacedBy: text(slug, 'replacedBy', record.replacedBy)
	};
}

/**
 * Checks one entry in reviews.md. Reviews are by people: a mentor, or a ninja checking the page
 * is easy to read. A problem is reported and the entry skipped, so the log never stops the build.
 */
function parseReview(position: number, entry: unknown): Review | null {
	const skip = (message: string): null => {
		warn(`reviews.md: review ${position} skipped: ${message}`);
		return null;
	};

	if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
		return skip('needs a page, date, role and outcome');
	}
	const { page, date, role, reviewer, outcome, note } = entry as Record<string, unknown>;

	if (typeof page !== 'string' || page === '') return skip('needs the page');
	if (typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(date))) {
		return skip("date must be a quoted date like '2026-11-29'");
	}

	const reviewRole = ROLES.find((item) => item === role);
	if (reviewRole === undefined) return skip(`role must be one of: ${ROLES.join(', ')}`);

	const reviewOutcome = OUTCOMES.find((item) => item === outcome);
	if (reviewOutcome === undefined) return skip(`outcome must be one of: ${OUTCOMES.join(', ')}`);

	// A ninja's name is never kept, even if someone types it in
	if (reviewRole === 'ninja' && reviewer !== undefined) {
		warn(`reviews.md: review ${position}: a ninja's name was removed`);
	}

	return {
		page,
		date,
		role: reviewRole,
		reviewer: reviewRole === 'mentor' && typeof reviewer === 'string' ? reviewer : undefined,
		outcome: reviewOutcome,
		note: typeof note === 'string' && note !== '' ? note : undefined
	};
}

// Front matter only. The page content is loaded separately, one page at a time.
const metadata = import.meta.glob<unknown>('/src/content/docs/**/*.md', {
	eager: true,
	query: '?metadata',
	import: 'metadata'
});

const reviewFile = import.meta.glob<unknown>('/src/content/reviews.md', {
	eager: true,
	query: '?metadata',
	import: 'metadata'
});

const reviewMeta = Object.values(reviewFile)[0];
let reviewList: unknown[] = [];
if (typeof reviewMeta === 'object' && reviewMeta !== null && !Array.isArray(reviewMeta)) {
	const found = (reviewMeta as Record<string, unknown>).reviews;
	if (Array.isArray(found)) reviewList = found;
	else warn('reviews.md: reviews must be a list, so no reviews were read');
} else {
	warn('reviews.md: missing or has no front matter, so no reviews were read');
}

const parsedReviews: Review[] = reviewList
	.map((entry: unknown, index: number) => parseReview(index + 1, entry))
	.filter((review): review is Review => review !== null)
	.sort((a, b) => a.date.localeCompare(b.date));

const today = new Date().toISOString().slice(0, 10);

// e.g. '/src/content/docs/reference/changelog.md' becomes slug 'reference/changelog'
const docsParsed = Object.entries(metadata).map(([path, meta]) => {
	const slug = path.replace('/src/content/docs/', '').replace(/\.md$/, '');
	const section = slug.split('/')[0];
	if (!sections.some((s) => s.slug === section)) {
		fail(slug, `the folder "${section}" is not listed in sections.ts`);
	}
	return { ...parseDoc(slug, meta), slug, section };
});

// Pages in a collection are checked like docs. e.g. '/src/content/charter/index.md' becomes
// slug 'charter/index', and its section is the collection, 'charter'.
const collectionParsed = Object.entries(collectionMetadata).map(([path, meta]) => {
	const slug = path.replace('/src/content/', '').replace(/\.md$/, '');
	const section = slug.split('/')[0];
	if (!collections.some((c) => c.slug === section)) {
		fail(slug, `the folder "${section}" is not listed in src/content/collections.ts`);
	}
	return { ...parseDoc(slug, meta), slug, section };
});

const parsed = [...docsParsed, ...collectionParsed];

const slugs = new Set(parsed.map((doc) => doc.slug));

const everyPage = parsed
	.map((doc) => {
		const own = parsedReviews.filter((review) => review.page === doc.slug);
		// Only a mentor's review that found nothing wrong, or fixed it, makes a page reviewed
		const passed = own.filter(
			(review) => review.role === 'mentor' && review.outcome !== 'needs-work'
		);
		const reviewedOn = passed.at(-1)?.date ?? null;

		// A page can't claim to be reviewed without a review: show it as needing one
		let status = doc.status;
		if (status === 'reviewed' && reviewedOn === null) {
			warn(`"${doc.slug}" says reviewed, but reviews.md has no mentor review for it`);
			status = 'needs-review';
		}

		const dueOn =
			reviewedOn === null
				? null
				: new Date(Date.parse(reviewedOn) + REVIEW_DAYS[doc.volatility] * DAY_MS)
						.toISOString()
						.slice(0, 10);

		const overdue = status === 'reviewed' && dueOn !== null && dueOn < today;
		// Not overdue yet, but due within the next 30 days
		const dueSoon =
			status === 'reviewed' &&
			dueOn !== null &&
			!overdue &&
			Date.parse(dueOn) - Date.parse(today) <= 30 * DAY_MS;
		if (overdue) warn(`"${doc.slug}" is due for review (last reviewed ${reviewedOn})`);

		// Has the tool this page is written against moved on since? Compared as 'major.minor'.
		let versionDrift: { name: string; wrote: string; now: string } | null = null;
		const track = tracks.find((item) => item.slug === doc.tracks);
		const now = track ? buildInfo.packages[track.package]?.split('.').slice(0, 2).join('.') : null;
		if (track && doc.appliesTo && now && now !== doc.appliesTo) {
			versionDrift = { name: track.title, wrote: doc.appliesTo, now };
			warn(
				`"${doc.slug}" is written for ${track.title} ${doc.appliesTo}, but this build uses ${now}`
			);
		}

		// Links to pages that don't exist are dropped, not fatal
		const existing = (field: string, slug: string | undefined) => {
			if (slug === undefined || slugs.has(slug)) return slug;
			warn(`"${doc.slug}" ${field} "${slug}" is not a docs page, so it was ignored`);
			return undefined;
		};
		const related = (doc.related ?? []).flatMap((slug) => existing('related', slug) ?? []);
		const replacedBy = existing('replacedBy', doc.replacedBy);

		return {
			...doc,
			status,
			related,
			replacedBy,
			versionDrift,
			reviewedOn,
			dueOn,
			overdue,
			dueSoon,
			lastReview: own.at(-1) ?? null
		};
	})
	.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

// The docs, and the collections' pages kept apart from them
const collectionSlugs: readonly string[] = collections.map((collection) => collection.slug);
export const docs = everyPage.filter((page) => !collectionSlugs.includes(page.section));

// The pages of one collection. A draft is only shown in `npm run dev`, never on the live site.
export function collectionPages(collection: string) {
	return everyPage.filter(
		(page) => page.section === collection && (import.meta.env.DEV || page.status !== 'draft')
	);
}

// The log, without entries for pages that don't exist (renamed or deleted)
export const reviews: Review[] = parsedReviews.filter((review) => {
	const exists = everyPage.some((page) => page.slug === review.page);
	if (!exists) warn(`reviews.md: "${review.page}" is not a docs page, so it was ignored`);
	return exists;
});

// Sections in the order set in sections.ts, skipping any with no pages yet
export const docsNav = sections
	.map((section) => ({ ...section, pages: docs.filter((doc) => doc.section === section.slug) }))
	.filter((section) => section.pages.length > 0);
