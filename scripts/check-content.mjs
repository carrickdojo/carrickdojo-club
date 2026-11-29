// Checks the content files for mistakes that the site build can't see. Runs before every build
// (npm runs it as "prebuild"), and by hand with: npm run check:content
//
// - A published page can't still have placeholders such as TODO or TO BE COMPLETED
// - A published page's pictures need a description (alt text)
// - A page's image and imageAlt go together, and the picture file must exist
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { contentFiles, getValue, readPage } from './content-files.mjs';

const PLACEHOLDER = /\bTODO\b|\bXXX\b|\[PLACEHOLDER\]|TO BE COMPLETED/;
// ![alt](address), including an empty alt
const PICTURE = /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g;

// Problems are collected and shown together at the end, so you can fix them in one go
const problems = [];
const problem = (file, message) => problems.push(`${file}: ${message}`);

// Check every content page in turn
for (const file of contentFiles()) {
	const page = readPage(file);
	if (page.missing) {
		problem(file, 'has no front matter');
		continue;
	}

	const published = getValue(page.lines, 'published') === 'true';
	const image = getValue(page.lines, 'image');
	const imageAlt = getValue(page.lines, 'imageAlt');

	if (getValue(page.lines, 'status') === 'draft') {
		problem(file, 'status draft is gone. Use "published: false" and "status: needs-review"');
	}

	if (image && !imageAlt) problem(file, 'image needs imageAlt');
	if (image && !/^https?:\/\//.test(image) && !existsSync(join(dirname(file), image))) {
		problem(file, `image "${image}" is not in the page's folder`);
	}

	// Code, in blocks or inline, is allowed to mention the words, so remove it before looking
	// for placeholders. The first expression removes ``` blocks, the second removes `inline code`.
	const text = page.rest.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

	if (published) {
		const found = PLACEHOLDER.exec(text);
		if (found) problem(file, `is published but still has a placeholder: ${found[0]}`);

		for (const [, alt, address] of text.matchAll(PICTURE)) {
			if (alt.trim() === '') problem(file, `picture ${address} has no description (alt text)`);
		}
	}
}

// Any problem stops the build (exit code 1 tells npm that the check failed)
if (problems.length > 0) {
	console.error(`Content check found ${problems.length} problem(s):`);
	for (const message of problems) console.error(`  ${message}`);
	process.exit(1);
}
console.log(`Content check: ${contentFiles().length} pages are fine.`);
