// What the webmaster's Publish screen shows: where every page stands, as counts and lists. It holds
// no text from any page and nothing about members, only titles and numbers. Server code only.
import { pageStatuses } from '#lib/server/doc-review.ts';

// One page in a list on the screen
export interface ListedPage {
	slug: string;
	title: string;
	area: string;
	// What publishing it adds to the commit: the page file, the page file and a review log line, or
	// only a review log line (a live page whose approval the log in git does not have yet)
	adds: 'page' | 'page-and-log' | 'log';
}

// One row of the table by area
export interface AreaRow {
	area: string;
	total: number;
	live: number;
	unpublished: number;
	ready: number;
	// Pages that need a review (never reviewed, needs work, edited since, or overdue)
	waiting: number;
}

export interface SiteStatus {
	total: number;
	live: number;
	unpublished: number;
	deprecated: number;
	drafts: number;
	// Everything that can be published now: pages approved for the text as it is (not live yet, or
	// live with a new draft), and approvals the review log in git does not have yet
	ready: ListedPage[];
	// How many pages are in each queue state
	never: number;
	needsWork: number;
	edited: number;
	overdue: number;
	dueSoon: number;
	areas: AreaRow[];
}

export async function siteStatus(): Promise<SiteStatus> {
	const status: SiteStatus = {
		total: 0,
		live: 0,
		unpublished: 0,
		deprecated: 0,
		drafts: 0,
		ready: [],
		never: 0,
		needsWork: 0,
		edited: 0,
		overdue: 0,
		dueSoon: 0,
		areas: []
	};
	const areas: Record<string, AreaRow> = {};
	for (const item of await pageStatuses()) {
		const { page } = item;
		if (page.status === 'deprecated') {
			status.deprecated++;
			continue;
		}
		const row = (areas[page.area] ??= {
			area: page.area,
			total: 0,
			live: 0,
			unpublished: 0,
			ready: 0,
			waiting: 0
		});
		const listed = { slug: page.slug, title: page.title, area: page.area };
		status.total++;
		row.total++;
		if (page.published) {
			status.live++;
			row.live++;
		} else {
			status.unpublished++;
			row.unpublished++;
		}
		if (item.hasDraft) status.drafts++;
		if (item.approved && (!page.published || item.hasDraft)) {
			status.ready.push({ ...listed, adds: item.pendingLogOn ? 'page-and-log' : 'page' });
			row.ready++;
		} else if (item.pendingLogOn) {
			// Live, no draft, approved: only the review log line is missing from git
			status.ready.push({ ...listed, adds: 'log' });
			row.ready++;
		}
		if (item.state === 'never') status.never++;
		else if (item.state === 'needs-work') status.needsWork++;
		else if (item.state === 'edited') status.edited++;
		else if (item.state === 'overdue') status.overdue++;
		else if (item.state === 'due-soon') status.dueSoon++;
		if (item.state && item.state !== 'due-soon') row.waiting++;
	}
	status.areas = Object.values(areas).sort((a, b) => a.area.localeCompare(b.area));
	return status;
}
