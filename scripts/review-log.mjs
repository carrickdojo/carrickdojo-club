// Reads the review log, src/content/reviews.md, for the scripts that copy reviews into the
// database and out of it. The log is a list in the front matter, written as "- page: ..." followed
// by "key: value" lines. This reads just that shape (it is not a general YAML reader), and takes
// off any quotes. It returns a list of objects such as { page, date, role, outcome, hash }.
import { readFileSync } from 'node:fs';

export const LOG_FILE = 'src/content/reviews.md';

export function readLog(file = LOG_FILE) {
	const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
	const entries = [];
	for (const line of front.split(/\r?\n/)) {
		if (line.trim().startsWith('#')) continue;
		const start = /^\s*-\s+(\w+):\s*(.*)$/.exec(line);
		const more = /^\s+(\w+):\s*(.*)$/.exec(line);
		const found = start ?? more;
		if (!found) continue;
		if (start) entries.push({});
		entries.at(-1)[found[1]] = found[2].replace(/^(['"])(.*)\1$/, '$2');
	}
	return entries.filter((entry) => entry.page);
}
