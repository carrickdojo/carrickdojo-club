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
import { FONT_ADDRESS } from '../src/lib/fonts.ts';
import { cleanTags, IMAGE_TYPES } from '../src/lib/image-rules.js';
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
		if (a.auto !== undefined && !/^[a-z][a-z-]*$/.test(a.auto))
			problem(ACHIEVEMENTS_FILE, `${name}: auto needs lowercase letters and dashes`);
	}
} catch (err) {
	problem(
		ACHIEVEMENTS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The picture library (src/content/images.json) is valid. The picture files themselves are only in
// the R2 bucket (uploaded by hand), not in this repository, so the files are not checked here.
const IMAGES_FILE = 'src/content/images.json';
let IMAGE_ADDRESS = 'https://images.carrickdojo.com/';
try {
	const library = JSON.parse(readFileSync(IMAGES_FILE, 'utf8'));
	if (!/^https:\/\/[a-z0-9.-]+$/.test(library.host ?? ''))
		problem(IMAGES_FILE, 'host must be an https address with no slash at the end');
	IMAGE_ADDRESS = `${library.host}/`;
	const categories = new Set(library.categories.map((c) => c.id));
	const seen = new Set();
	for (const item of library.images) {
		const name = `image "${item.id}"`;
		if (seen.has(item.id)) problem(IMAGES_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(IMAGES_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(IMAGES_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.alt || item.alt.length > 125 || /["<>]/.test(item.alt))
			problem(IMAGES_FILE, `${name}: alt text is needed, at most 125 characters, no quotes or <>`);
		if (!item.licence || item.licence.length > 80)
			problem(IMAGES_FILE, `${name}: licence is needed, at most 80 characters`);
		if (!item.credit || item.credit.length > 80)
			problem(IMAGES_FILE, `${name}: credit is needed, at most 80 characters`);
		if (
			!Array.isArray(item.tags) ||
			item.tags.length < 1 ||
			cleanTags(item.tags.join(',')).join(',') !== item.tags.join(',')
		)
			problem(
				IMAGES_FILE,
				`${name}: tags must be a list of 1 to 10 clean tags (lowercase letters, digits, dashes, 2 to 20 characters, no repeats)`
			);
		if (!categories.has(item.category))
			problem(IMAGES_FILE, `${name}: unknown category "${item.category}"`);
		for (const side of ['width', 'height'])
			if (!Number.isInteger(item[side]) || item[side] < 1 || item[side] > 2000)
				problem(IMAGES_FILE, `${name}: ${side} must be a whole number from 1 to 2000`);
		if (
			!new RegExp(`^[a-z0-9][a-z0-9-]*\\.(${Object.keys(IMAGE_TYPES).join('|')})$`).test(
				item.file ?? ''
			)
		) {
			problem(IMAGES_FILE, `${name}: file must be lowercase, ending .svg, .webp or .png`);
			continue;
		}
	}
} catch (err) {
	problem(
		IMAGES_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The snippets file (src/content/snippets.json) is valid: known categories, no repeated IDs, each
// one has some code, nothing is too big, and nothing reaches the network (the sandbox blocks it
// anyway, so it would only be broken)
const SNIPPETS_FILE = 'src/content/snippets.json';
try {
	const snippets = JSON.parse(readFileSync(SNIPPETS_FILE, 'utf8'));
	const categories = new Set(snippets.categories.map((c) => c.id));
	const seen = new Set();
	for (const item of snippets.snippets) {
		const name = `snippet "${item.id}"`;
		if (seen.has(item.id)) problem(SNIPPETS_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(SNIPPETS_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(SNIPPETS_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.description || item.description.length > 120)
			problem(SNIPPETS_FILE, `${name}: description is needed, at most 120 characters`);
		if (item.credit !== undefined && (typeof item.credit !== 'string' || item.credit.length > 120))
			problem(SNIPPETS_FILE, `${name}: credit must be text, at most 120 characters`);
		if (item.needs !== undefined && !snippets.snippets.some((other) => other.id === item.needs))
			problem(SNIPPETS_FILE, `${name}: needs "${item.needs}", which does not exist`);
		if (!categories.has(item.category))
			problem(SNIPPETS_FILE, `${name}: unknown category "${item.category}"`);
		if (item.kind !== 'snippet' && item.kind !== 'example')
			problem(SNIPPETS_FILE, `${name}: kind must be "snippet" or "example"`);
		if (!item.html && !item.css && !item.js)
			problem(SNIPPETS_FILE, `${name}: needs html, css or js`);
		for (const part of ['html', 'css', 'js']) {
			const code = item[part] ?? '';
			if (typeof code !== 'string') problem(SNIPPETS_FILE, `${name}: ${part} must be text`);
			else if (code.length > 24000)
				problem(SNIPPETS_FILE, `${name}: ${part} is over 24000 characters`);
			else if (
				/<script[^>]*\ssrc=|<link\b|@import|(?:src|href)=["']https?:|<img[^>]*\ssrc=["'](?!data:)|url\(\s*["']?(?!data:|#)/i.test(
					code.replaceAll(IMAGE_ADDRESS, 'data:').replaceAll(FONT_ADDRESS, 'data:')
				)
			)
				problem(
					SNIPPETS_FILE,
					`${name}: ${part} loads something from outside (the sandbox has no network, so it would be broken). Pictures must be data: addresses or SVG`
				);
		}
	}
} catch (err) {
	problem(
		SNIPPETS_FILE,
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
