// Checks the content files for mistakes that the site build can't see. Runs before every build
// (pnpm runs it as "prebuild"), and by hand with: pnpm run check:content
//
// - A published page can't still have placeholders such as TODO or TO BE COMPLETED
// - A published page's pictures need a description (alt text)
// - A page's image and imageAlt go together, and the picture file must exist
// - The achievements file (src/content/achievements.json) is valid: known icons and categories,
//   no repeated IDs
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ICONS } from '../src/lib/achievement-icons.js';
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

// The achievements file. It is data, not a page, so it is checked here on its own.
const ACHIEVEMENTS_FILE = 'src/content/achievements.json';
try {
	const { categories, achievements } = JSON.parse(readFileSync(ACHIEVEMENTS_FILE, 'utf8'));
	const categoryIds = new Set();
	for (const category of categories) {
		if (!category.id || !category.label)
			problem(ACHIEVEMENTS_FILE, 'a category needs an id and a label');
		if (categoryIds.has(category.id))
			problem(ACHIEVEMENTS_FILE, `category "${category.id}" is repeated`);
		categoryIds.add(category.id);
	}
	const ids = new Set();
	for (const a of achievements) {
		const name = `achievement "${a.id}"`;
		if (!/^[a-z0-9-]+$/.test(a.id ?? ''))
			problem(ACHIEVEMENTS_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
		if (ids.has(a.id)) problem(ACHIEVEMENTS_FILE, `${name} is repeated`);
		ids.add(a.id);
		if (!a.title || a.title.length > 40)
			problem(ACHIEVEMENTS_FILE, `${name}: the title needs 1 to 40 characters`);
		if (!a.description || a.description.length > 120)
			problem(ACHIEVEMENTS_FILE, `${name}: the description needs 1 to 120 characters`);
		if (!categoryIds.has(a.category))
			problem(ACHIEVEMENTS_FILE, `${name}: category "${a.category}" is not in the list`);
		if (!(a.icon in ICONS))
			problem(
				ACHIEVEMENTS_FILE,
				`${name}: icon "${a.icon}" is not one of: ${Object.keys(ICONS).join(', ')}`
			);
		if (a.secret !== undefined && typeof a.secret !== 'boolean')
			problem(ACHIEVEMENTS_FILE, `${name}: secret must be true or false`);
	}
} catch (err) {
	problem(
		ACHIEVEMENTS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// Any problem stops the build (exit code 1 tells pnpm that the check failed)
if (problems.length > 0) {
	console.error(`Content check found ${problems.length} problem(s):`);
	for (const message of problems) console.error(`  ${message}`);
	process.exit(1);
}
console.log(`Content check: ${contentFiles().length} pages are fine.`);
