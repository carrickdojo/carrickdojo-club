// The settings and address rules for content pages. Nothing here needs Vite or SvelteKit, so the
// loader (content.ts) and the tests can both import it.

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// How quickly a page goes out of date: CSS basics hardly ever, SvelteKit often
export const VOLATILITIES = ['low', 'medium', 'high'] as const;
// Only a person can make a page 'reviewed', by adding a review to src/content/reviews.md
export const STATUSES = ['needs-review', 'reviewed', 'deprecated'] as const;
export const OUTCOMES = ['ok', 'updated', 'needs-work'] as const;
// Who can write a review. A page is only 'reviewed' by its approver.
export const ROLES = ['mentor', 'ninja', 'safeguarding-officer'] as const;
export const APPROVERS = ['mentor', 'safeguarding-officer'] as const;

// Who a page is for. It is a label, never a lock: the whole site is public.
export const AUDIENCES = ['ninja', 'parent', 'mentor', 'web-team', 'everyone'] as const;
export const AUDIENCE_LABELS: Record<(typeof AUDIENCES)[number], string> = {
	ninja: '🥷 For ninjas',
	parent: '👪 For parents',
	mentor: '🧑‍🏫 For mentors',
	'web-team': '🕸️ For the web team',
	everyone: '🌍 For everyone'
};

export type Audience = (typeof AUDIENCES)[number];
export type Approver = (typeof APPROVERS)[number];

// A section.ts file in each area (a folder in src/routes, or src/content/home) sets its defaults
export interface SectionConfig {
	title: string;
	description: string;
	// Who must review the pages before they count as reviewed. Default: a mentor.
	approver?: Approver;
	// Who the pages are for. Default: everyone.
	audience?: Audience;
	// If true, a page can't be published until its approver has reviewed it
	requireReview?: boolean;
}

export interface PageInfo {
	// The folder the page belongs to, e.g. 'docs' or 'safeguarding'
	area: string;
	// The name used by `related`, `replacedBy` and the review log. Docs leave out the 'docs/' part.
	slug: string;
	// The address of the page, or '' for a block that has none
	route: string;
	// The file, from the project folder
	file: string;
}

/**
 * Works out what a content file is from its path, or returns null if it is not in a valid place.
 *
 * /src/routes/docs/how-to/add-a-poll/+page.md      docs, slug 'how-to/add-a-poll'
 * /src/routes/safeguarding/reporting/+page.md      slug 'safeguarding/reporting'
 * /src/routes/safeguarding/+page.md                slug 'safeguarding/index', the landing page
 * /src/content/home/welcome.md                     a front page block, slug 'home/welcome'
 */
export function pageInfo(path: string): PageInfo | null {
	const file = path.replace(/^\//, '');

	const block = /^\/src\/content\/([^/]+)\/(.+)\.md$/.exec(path);
	if (block) return { area: block[1], slug: `${block[1]}/${block[2]}`, route: '', file };

	const landing = /^\/src\/routes\/([^/]+)\/\+page\.md$/.exec(path);
	if (landing) {
		// The docs have no landing page: /docs sends readers to the welcome page
		if (landing[1] === 'docs') return null;
		return { area: landing[1], slug: `${landing[1]}/index`, route: `/${landing[1]}`, file };
	}

	const page = /^\/src\/routes\/([^/]+)\/(.+)\/\+page\.md$/.exec(path);
	if (page) {
		const [, area, rest] = page;
		return {
			area,
			slug: area === 'docs' ? rest : `${area}/${rest}`,
			route: `/${area}/${rest}`,
			file
		};
	}

	return null;
}

// The area that a section.ts file belongs to, or null if it is somewhere else
export function sectionArea(path: string): string | null {
	return /^\/src\/(?:routes|content)\/([^/]+)\/section\.ts$/.exec(path)?.[1] ?? null;
}
