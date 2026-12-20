// The content loader. It reads the front matter of every page in src/content, checks it, fills in
// defaults, joins each page to its reviews, and works out its status and freshness. A mistake in
// a page's front matter stops the build, so it can never reach the live site. Routes and
// components use the functions exported near the bottom of this file.
import { tags } from '../content/docs/tags';
import { tracks } from '../content/docs/tracks';
import hashes from 'virtual:page-hashes';
import { buildInfo } from '#lib/build-info.ts';
import {
	APPROVERS,
	AUDIENCES,
	CODE_LANGUAGES,
	LEVELS,
	OUTCOMES,
	pageInfo,
	imagePath,
	ROLES,
	sectionArea,
	STATUSES,
	TEXT_KINDS,
	TEXT_LANGUAGES,
	VOLATILITIES,
	type Approver,
	type Audience,
	type AreaSection,
	type SectionConfig
} from '#lib/content-schema.ts';

// How many days a review stays fresh, by volatility
export const REVIEW_DAYS = { low: 365, medium: 183, high: 92 } as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KEYS = [
	'title',
	'description',
	'menuTitle',
	'order',
	'level',
	'volatility',
	'status',
	'published',
	'approver',
	'audience',
	'tags',
	'icon',
	'image',
	'imageAlt',
	'source',
	'license',
	'tracks',
	'created',
	'updated',
	'revisions',
	'appliesTo',
	'assisted',
	'related',
	'replacedBy',
	'author',
	'language',
	'kind',
	'citation',
	'permission',
	'code',
	'topic'
];

export interface ContentMeta {
	title: string;
	description?: string;
	// A shorter name for menus. Defaults to the title.
	menuTitle?: string;
	order?: number;
	level?: (typeof LEVELS)[number];
	// Defaults: volatility 'medium', status 'needs-review'
	volatility: (typeof VOLATILITIES)[number];
	status: (typeof STATUSES)[number];
	// Only a published page is shown on the live site. Default: false. `pnpm run dev` shows all.
	published: boolean;
	// Who must review the page. Default: the section's approver, or a mentor.
	approver: Approver;
	// Who the page is for. Default: the section's audience, or everyone. Only a label.
	audience: Audience;
	// True if the page set its own audience
	audienceSet: boolean;
	// Dates as 'YYYY-MM-DD'. Fill them in with `pnpm run docs:dates`.
	created?: string;
	updated?: string;
	// How many times the page has been changed. Fill it in with `pnpm run docs:dates`.
	revisions?: number;
	tags?: string[];
	icon?: string;
	// A picture for the page, as a path from the page's folder, and its description
	image?: string;
	imageAlt?: string;
	// Where the text comes from (an address), and the permission to use it
	source?: string;
	license?: string;
	// The tool this page is written against, e.g. 'sveltekit', and its version as 'major.minor'
	// e.g. '3.2'. The page is flagged when the version in use moves on.
	tracks?: string;
	appliesTo?: string;
	// True if AI helped write the page
	assisted?: boolean;
	// Other pages to link to, as slugs like 'how-it-works/typing'
	related?: string[];
	// For a deprecated page: the slug of the page that replaces it
	replacedBy?: string;
	// Typing texts only (src/content/typing-texts): who wrote it, its language, the kind of text, where
	// it comes from, who allowed us to use it, and (for code) the programming language. The review
	// system uses `language` to find the right translator.
	author?: string;
	language?: (typeof TEXT_LANGUAGES)[number];
	kind?: (typeof TEXT_KINDS)[number];
	citation?: string;
	permission?: string;
	code?: (typeof CODE_LANGUAGES)[number];
	// For a file of quotes: the category, such as computing
	topic?: string;
}

export interface Review {
	page: string;
	date: string;
	role: (typeof ROLES)[number];
	reviewer?: string;
	outcome: (typeof OUTCOMES)[number];
	note?: string;
	// A fingerprint of the page when it was reviewed (see the pageHashes plugin in vite.config.ts).
	// Reviews made on the site have one. Older ones don't, and count for any version of the page.
	hash?: string;
}

function fail(slug: string, message: string): never {
	throw new Error(`Page "${slug}": ${message}`);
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
 * `section` holds the defaults for the area the page is in (see its section.ts).
 */
function parsePage(slug: string, meta: unknown, section: SectionConfig): ContentMeta {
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

	if (record.status === 'draft') {
		fail(slug, 'status draft is gone. Use "published: false", and "status: needs-review"');
	}

	let published = false;
	if (record.published !== undefined) {
		if (typeof record.published !== 'boolean') fail(slug, 'published must be true or false');
		published = record.published;
	}

	const approver =
		record.approver === undefined
			? (section.approver ?? 'mentor')
			: oneOf(slug, 'approver', record.approver, APPROVERS);
	if (approver === 'translator' && record.language === undefined) {
		fail(slug, 'a page approved by a translator needs a language (en, ga, fr or uk)');
	}
	const audience =
		record.audience === undefined
			? (section.audience ?? 'everyone')
			: oneOf(slug, 'audience', record.audience, AUDIENCES);

	const image = text(slug, 'image', record.image);
	const imageAlt = text(slug, 'imageAlt', record.imageAlt);
	if (image && !imageAlt)
		fail(slug, 'image needs imageAlt, a description for people who cannot see it');
	if (imageAlt && !image) warn(`"${slug}" has imageAlt but no image, so it was ignored`);

	const source = text(slug, 'source', record.source);
	if (source && !/^https?:\/\//.test(source))
		fail(slug, 'source must be an address like https://...');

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
		warn(`"${slug}" has no ${name} date (run: pnpm run docs:dates)`);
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
			warn(`"${slug}" has a bad revisions count (run: pnpm run docs:dates)`);
		}
	}

	return {
		title,
		description: text(slug, 'description', record.description),
		menuTitle: text(slug, 'menuTitle', record.menuTitle),
		order: record.order,
		level,
		volatility:
			record.volatility === undefined
				? 'medium'
				: oneOf(slug, 'volatility', record.volatility, VOLATILITIES),
		status:
			record.status === undefined ? 'needs-review' : oneOf(slug, 'status', record.status, STATUSES),
		published,
		approver,
		audience,
		audienceSet: record.audience !== undefined,
		created,
		updated,
		revisions,
		tags: pageTags,
		icon: text(slug, 'icon', record.icon),
		image,
		imageAlt: image ? imageAlt : undefined,
		source,
		license: text(slug, 'license', record.license),
		tracks: track,
		appliesTo,
		assisted: record.assisted,
		related,
		replacedBy: text(slug, 'replacedBy', record.replacedBy),
		author: text(slug, 'author', record.author),
		language:
			record.language === undefined
				? undefined
				: oneOf(slug, 'language', record.language, TEXT_LANGUAGES),
		kind: record.kind === undefined ? undefined : oneOf(slug, 'kind', record.kind, TEXT_KINDS),
		citation: text(slug, 'citation', record.citation),
		permission: text(slug, 'permission', record.permission),
		topic: text(slug, 'topic', record.topic),
		code: record.code === undefined ? undefined : oneOf(slug, 'code', record.code, CODE_LANGUAGES)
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
	const { page, date, role, reviewer, outcome, note, hash } = entry as Record<string, unknown>;

	if (typeof page !== 'string' || page === '') return skip('needs the page');
	if (typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(date))) {
		return skip("date must be a quoted date like '2026-11-29'");
	}

	const reviewRole = ROLES.find((item) => item === role);
	if (reviewRole === undefined) return skip(`role must be one of: ${ROLES.join(', ')}`);

	const reviewOutcome = OUTCOMES.find((item) => item === outcome);
	if (reviewOutcome === undefined) return skip(`outcome must be one of: ${OUTCOMES.join(', ')}`);

	if (hash !== undefined && (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash))) {
		return skip('hash must be 64 letters and digits, as `pnpm run reviews:export` writes it');
	}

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
		note: typeof note === 'string' && note !== '' ? note : undefined,
		hash: typeof hash === 'string' ? hash : undefined
	};
}

// Front matter only. A page's text is loaded separately, one page at a time, by its route.
// Every Markdown file in a folder of src/content is a page, except the polls and the files that
// sit straight in src/content (the review log and the session schedule), which are data.
const metadata = import.meta.glob<unknown>(['/src/content/*/**/*.md', '!/src/content/polls/**'], {
	eager: true,
	query: '?metadata',
	import: 'metadata'
});

// The defaults of each area, from the section.ts file in its folder
const sectionFiles = import.meta.glob<SectionConfig>('/src/content/*/section.ts', {
	eager: true,
	import: 'section'
});
const areas = new Map<string, SectionConfig>();
for (const [path, config] of Object.entries(sectionFiles)) {
	const area = sectionArea(path);
	if (area) areas.set(area, config);
}

// The sections of each area that groups its pages into section folders, from the sections.ts file
// in its folder (such as src/content/docs). An area with no sections.ts keeps its pages straight
// in its folder.
const sectionListFiles = import.meta.glob<readonly AreaSection[]>('/src/content/*/sections.ts', {
	eager: true,
	import: 'sections'
});
const areaSections = new Map<string, readonly AreaSection[]>();
for (const [path, list] of Object.entries(sectionListFiles)) {
	const area = /^\/src\/content\/([^/]+)\/sections\.ts$/.exec(path)?.[1];
	if (area) areaSections.set(area, list);
}

/** The title, description and defaults of an area such as 'safeguarding', from its section.ts */
export function sectionConfig(area: string): SectionConfig | undefined {
	return areas.get(area);
}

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

// e.g. '/src/content/docs/reference/changelog.md' becomes slug 'docs/reference/changelog'
const parsed = Object.entries(metadata).map(([path, meta]) => {
	const info = pageInfo(path);
	if (!info) {
		fail(path, 'a content page is a .md file in a folder of src/content, such as src/content/home');
	}
	const config = areas.get(info.area);
	if (!config) fail(info.slug, `the folder "${info.area}" needs a section.ts file`);

	// An area with a sections.ts keeps each page in one of its section folders. Any other area keeps
	// its pages straight in its folder, and is a section of its own.
	const listed = areaSections.get(info.area);
	if (listed && !info.section) {
		fail(info.slug, `a page in "${info.area}" goes in one of the section folders in sections.ts`);
	}
	if (!listed && info.section) {
		fail(info.slug, `"${info.area}" has no sections.ts, so its pages go straight in its folder`);
	}
	if (listed && info.section && !listed.some((s) => s.slug === info.section)) {
		fail(info.slug, `the folder "${info.section}" is not listed in sections.ts`);
	}
	const section = info.section ?? info.area;
	return { ...parsePage(info.slug, meta, config), ...info, section, config };
});

const slugs = new Set(parsed.map((doc) => doc.slug));

const everyPage = parsed
	.map((doc) => {
		const own = parsedReviews.filter((review) => review.page === doc.slug);
		// A review counts if it was made by the page's approver (or the Safeguarding Officer, who may
		// review any page) and found nothing wrong, or fixed it
		const counted = own.filter(
			(review) =>
				(review.role === doc.approver || review.role === 'safeguarding-officer') &&
				review.outcome !== 'needs-work'
		);
		// It still counts only while the page says what it said then. A review with no fingerprint
		// (an older one) counts for any version.
		const currentHash = hashes[doc.file];
		const passed = counted.filter(
			(review) => review.hash === undefined || review.hash === currentHash
		);
		const reviewedOn = passed.at(-1)?.date ?? null;
		// Reviewed once, but the text has changed since
		const editedSinceReview = passed.length === 0 && counted.length > 0;

		// The status follows the reviews: reviewed while a review counts, and needing one otherwise.
		// A deprecated page stays deprecated. (`status: reviewed` in the page itself is not needed.)
		let status = doc.status;
		if (status !== 'deprecated') status = reviewedOn === null ? 'needs-review' : 'reviewed';
		if (doc.status === 'reviewed' && reviewedOn === null) {
			warn(
				`"${doc.slug}" says reviewed, but reviews.md has no current ${doc.approver} review for it`
			);
		}

		// A section can say its pages must be reviewed before they are published
		if (doc.published && doc.config.requireReview && status !== 'reviewed') {
			const message = `is published but has no ${doc.approver} review. Set published: false until it is reviewed.`;
			if (import.meta.env.DEV) warn(`"${doc.slug}" ${message}`);
			else fail(doc.slug, message);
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
			warn(`"${doc.slug}" ${field} "${slug}" is not a page, so it was ignored`);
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
			editedSinceReview,
			reviewedOn,
			dueOn,
			overdue,
			dueSoon,
			lastReview: own.at(-1) ?? null
		};
	})
	.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

export type Page = (typeof everyPage)[number];

// A page that isn't published is only shown in `pnpm run dev`, never on the live site
export const isVisible = (page: Page): boolean => import.meta.env.DEV || page.published;

// Every page, published or not. For the people who look after the site, in `pnpm run dev`.
export const allPages = everyPage;

const visible = everyPage.filter(isVisible);

// The docs, and the pages of the other areas kept apart from them
export const docs = visible.filter((page) => page.area === 'docs');

/** The pages of one area, such as 'safeguarding' or 'home' */
export function sectionPages(area: string): Page[] {
	return visible.filter((page) => page.area === area);
}

/**
 * The page with this slug, published or not. The route decides what to show for one that isn't
 * published (a 404 on the live site). Slugs start with the area: 'safeguarding/reporting',
 * 'docs/how-to/add-a-docs-page'.
 */
export function pageBySlug(slug: string | null | undefined): Page | undefined {
	return slug ? everyPage.find((page) => page.slug === slug) : undefined;
}

/**
 * The page of an area with this name, which is the slug without the area and is also the address
 * after the area, such as 'how-to/add-a-docs-page' for the docs.
 */
export function pageByName(area: string, name: string | null | undefined): Page | undefined {
	return name ? pageBySlug(`${area}/${name}`) : undefined;
}

// Pictures beside the Markdown files. Only the address is used, the file is not read.
const pictures = import.meta.glob<string>('/src/content/*/*.{svg,png,jpg,jpeg,webp,avif,gif}', {
	eager: true,
	query: '?url',
	import: 'default'
});

/** The address of a page's picture (its `image` front matter), or undefined if it has none */
export function imageFor(page: Page): string | undefined {
	if (!page.image) return undefined;
	return pictures[imagePath(page.file, page.image)];
}

// The log, without entries for pages that don't exist (renamed or deleted)
export const reviews: Review[] = parsedReviews.filter((review) => {
	const exists = everyPage.some((page) => page.slug === review.page);
	if (!exists) warn(`reviews.md: "${review.page}" is not a page, so it was ignored`);
	return exists;
});

/**
 * The sections of an area that has them, with their pages, in the order set in its sections.ts.
 * A section with no pages yet is left out.
 */
export function sectionNav(area: string) {
	const pages = sectionPages(area);
	return (areaSections.get(area) ?? [])
		.map((section) => ({
			...section,
			pages: pages.filter((page) => page.section === section.slug)
		}))
		.filter((section) => section.pages.length > 0);
}
