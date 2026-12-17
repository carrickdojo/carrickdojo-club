// After a build: makes sure no text from a page that isn't published is in the output.
// Runs after every build (pnpm runs it as "postbuild"), and by hand with: pnpm run check:build
//
// For each unpublished page this takes a distinctive run of words from its text and looks for it
// in the built files. The words are only ever read here, never printed.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contentFiles, getValue, readPage } from './content-files.mjs';

// Only what readers can download: the browser files and the pages built in advance
const OUTPUT = [
	'.svelte-kit/output/client',
	'.svelte-kit/output/prerendered',
	'.vercel/output/static'
];
const TEXT_FILE = /\.(js|mjs|html|json|css|txt|xml)$/;
// At least 30 letters and spaces in a row, such as a sentence of plain words
const RUN = /[A-Za-z][A-Za-z ,]{29,}/g;

// Lists the text files under a folder, including folders inside it. Images and fonts are skipped,
// because only text can contain a page's words.
function files(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? files(path) : TEXT_FILE.test(name) ? [path] : [];
	});
}

const folders = OUTPUT.filter((dir) => existsSync(dir));
if (folders.length === 0) {
	console.error('Build check: no build output found. Run: pnpm run build');
	process.exit(1);
}

// A few markers for each unpublished page: short runs of its own words to search for.
// Pages that are published, or have no front matter, give no markers.
const markers = contentFiles().flatMap((file) => {
	const page = readPage(file);
	if (page.missing || getValue(page.lines, 'published') === 'true') return [];
	const body = page.rest.replace(/```[\s\S]*?```/g, '');
	// The first three such runs, so one odd sentence can't hide a leak
	const runs = [...body.replace(/[*_`>#]/g, '').matchAll(RUN)].slice(0, 3);
	return runs.map((run) => ({ file, words: run[0].trim() }));
});

// Look in every built text file for every marker. A match means that page's text leaked.
const leaks = [];
for (const path of folders.flatMap(files)) {
	const text = readFileSync(path, 'utf8');
	for (const marker of markers) {
		if (text.includes(marker.words)) leaks.push(`${marker.file} is in ${path}`);
	}
}

// A leak stops the build with an error, so it can't be deployed by mistake
if (leaks.length > 0) {
	console.error('Build check: text from a page that is not published is in the build output:');
	for (const leak of leaks) console.error(`  ${leak}`);
	process.exit(1);
}
console.log(
	`Build check: no text from the ${new Set(markers.map((m) => m.file)).size} unpublished pages is in the build output.`
);
