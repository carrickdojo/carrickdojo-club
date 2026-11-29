// Finds the content pages and reads their front matter. Shared by docs.mjs, check-content.mjs and
// check-build.mjs. Every .md file in a folder of src/content is a page, except the polls, which are
// data. The review log and the session schedule sit straight in src/content, so they are not pages.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONTENT = 'src/content';

function walk(dir, wanted) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return walk(path, wanted);
		return wanted(entry.name) ? [path] : [];
	});
}

// Every content page, as a path from the project folder
export function contentFiles() {
	if (!existsSync(CONTENT)) return [];
	return readdirSync(CONTENT, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && entry.name !== 'polls')
		.flatMap((entry) => walk(join(CONTENT, entry.name), (name) => name.endsWith('.md')))
		.sort();
}

// Front matter is the lines between the first two --- lines
export function split(text) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
	if (!match) return null;
	return { lines: match[1].split('\n'), rest: text.slice(match[0].length) };
}

export function getValue(lines, key) {
	const line = lines.find((item) => item.startsWith(`${key}:`));
	return line
		? line
				.slice(key.length + 1)
				.trim()
				.replace(/^['"]|['"]$/g, '')
		: undefined;
}

// A page, with its front matter lines and its text
export function readPage(file) {
	const parts = split(readFileSync(file, 'utf8'));
	return parts ? { file, ...parts } : { file, lines: [], rest: '', missing: true };
}
