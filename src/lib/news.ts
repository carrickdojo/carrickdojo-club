// The news on the front page. It is read from src/content/news.md at build time: a list of items,
// each with a date and one line of text. A mistake in the file is reported and that item is left
// out, but it never stops the build.
const file = import.meta.glob<unknown>('/src/content/news.md', {
	eager: true,
	query: '?metadata',
	import: 'metadata'
});

export interface NewsItem {
	// 'YYYY-MM-DD'
	date: string;
	text: string;
}

// How many items the front page shows
const SHOWN = 5;

function warn(message: string): void {
	if (import.meta.env.SSR) console.warn(`news: ${message}`);
}

const meta = Object.values(file)[0];
const found =
	typeof meta === 'object' && meta !== null ? (meta as Record<string, unknown>).items : undefined;
if (!Array.isArray(found))
	warn('news.md is missing or has no list called items, so there is no news');

// Keeps the items that have a real date and some text, newest first (the sort is stable, so items
// with the same date stay in the order they are written)
const items: NewsItem[] = (Array.isArray(found) ? found : [])
	.map((entry: unknown, index: number): NewsItem | null => {
		const item = (entry ?? {}) as Record<string, unknown>;
		const { date, text } = item;
		if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
			warn(`item ${index + 1} needs a quoted date such as '2026-12-17', so it was left out`);
			return null;
		}
		if (typeof text !== 'string' || text.trim() === '' || text.length > 200) {
			warn(`item ${index + 1} needs some text, 200 characters at most, so it was left out`);
			return null;
		}
		return { date, text: text.trim() };
	})
	.filter((item): item is NewsItem => item !== null)
	.sort((a, b) => b.date.localeCompare(a.date));

/** The newest news items for the front page */
export const latestNews: NewsItem[] = items.slice(0, SHOWN);
