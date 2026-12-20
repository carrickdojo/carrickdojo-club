// The settings and address rules for content pages. Nothing here needs Vite or SvelteKit, so the
// loader (content.ts) and the tests can both import it.

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// How quickly a page goes out of date: CSS basics hardly ever, SvelteKit often
export const VOLATILITIES = ['low', 'medium', 'high'] as const;
// Only a person can make a page 'reviewed', by adding a review to src/content/reviews.md
export const STATUSES = ['needs-review', 'reviewed', 'deprecated'] as const;
export const OUTCOMES = ['ok', 'updated', 'needs-work'] as const;
// Who can write a review. A page is only 'reviewed' by its approver.
export const ROLES = ['mentor', 'ninja', 'safeguarding-officer', 'translator'] as const;
// A translator approves the texts in one language (see TEXT_LANGUAGES). Which language is the page's
// own `language`, and the member needs the role `translator-<language>`.
export const APPROVERS = ['mentor', 'safeguarding-officer', 'translator'] as const;

// The typing texts (src/content/typing-texts): the languages, and the kinds of text
export const TEXT_LANGUAGES = ['en', 'ga', 'fr', 'uk'] as const;
export const TEXT_KINDS = ['poem', 'quote', 'code'] as const;
export const CODE_LANGUAGES = ['html', 'css', 'javascript', 'python', 'yaml'] as const;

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

// The section.ts file in each area's folder in src/content (such as src/content/safeguarding)
// sets the defaults for that area's pages. A page can override any of them in its front matter.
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

// A section folder of an area that groups its pages, listed in the area's sections.ts
export interface AreaSection {
	slug: string;
	title: string;
}

export interface PageInfo {
	// The folder in src/content the page belongs to, e.g. 'docs' or 'safeguarding'
	area: string;
	// The folder inside the area, for an area that has sections. Otherwise undefined.
	section?: string;
	// The name used by `related`, `replacedBy` and the review log: the area, then the name
	slug: string;
	// The rest of the slug, which is also the address after the area: 'reporting' for
	// /safeguarding/reporting, 'how-to/add-a-docs-page' for /docs/how-to/add-a-docs-page
	name: string;
	// The file, from the project folder
	file: string;
}

/**
 * Works out what a content file is from its path, or returns null if it is not in a valid place.
 *
 * /src/content/safeguarding/reporting.md        slug 'safeguarding/reporting', name 'reporting'
 * /src/content/home/welcome-message.md          slug 'home/welcome-message'
 * /src/content/docs/how-to/add-a-docs-page.md   section 'how-to', slug 'docs/how-to/add-a-docs-page'
 *
 * A page is straight in its area's folder, or in a section folder inside it. Whether the area has
 * sections is checked where the pages are loaded, because only its sections.ts knows.
 */
export function pageInfo(path: string): PageInfo | null {
	const found = /^\/src\/content\/([^/]+)\/(?:([^/]+)\/)?([^/]+)\.md$/.exec(path);
	if (!found) return null;
	const [, area, section, page] = found;
	const name = section ? `${section}/${page}` : page;
	return { area, section, slug: `${area}/${name}`, name, file: path.replace(/^\//, '') };
}

// The area that a section.ts file belongs to, or null if it is somewhere else
export function sectionArea(path: string): string | null {
	return /^\/src\/content\/([^/]+)\/section\.ts$/.exec(path)?.[1] ?? null;
}

/**
 * The address of a picture named in a page's front matter, such as './welcome.svg', worked out
 * from the page's own file. Pictures sit beside the Markdown file, in the same folder.
 */
export function imagePath(file: string, image: string): string {
	const folder = file.replace(/[^/]+$/, '');
	return `/${folder}${image.replace(/^\.\//, '')}`;
}
