// Finds the content pages and reads their front matter. Shared by docs.mjs, check-content.mjs and
// check-build.mjs. Every .md file in a folder of src/content is a page, except the polls, which are
// data. The review log and the session schedule sit straight in src/content, so they are not pages.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONTENT = 'src/content';

// Lists every file under a folder, including folders inside it. `wanted` is a function that
// decides from a file's name whether to include it. Returns nothing if the folder is missing.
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

// Front matter is the settings between the first two --- lines at the top of a page.
// This splits a page's text into those lines and everything after them. The regular expression
// matches '---', some lines, then '---', and returns null when the page has no front matter.
export function split(text) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
	if (!match) return null;
	return { lines: match[1].split('\n'), rest: text.slice(match[0].length) };
}

// Reads one setting from the front matter lines, such as 'published' from "published: true".
// It removes any quotes around the value, and returns undefined if the setting isn't there.
export function getValue(lines, key) {
	const line = lines.find((item) => item.startsWith(`${key}:`));
	return line
		? line
				.slice(key.length + 1)
				.trim()
				.replace(/^['"]|['"]$/g, '')
		: undefined;
}

// Reads a page file. Gives back its front matter lines (`lines`) and its text (`rest`), or a
// `missing` flag if the page has no front matter, so callers can report it.
export function readPage(file) {
	const parts = split(readFileSync(file, 'utf8'));
	return parts ? { file, ...parts } : { file, lines: [], rest: '', missing: true };
}
