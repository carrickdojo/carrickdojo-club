// Docs helper. Run it from the project folder with npm:
//   npm run docs:dates                                    fills in created, updated and revisions
//   npm run docs:new -- how-to/my-guide "My guide"        makes a new page with good defaults
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DOCS = 'src/content/docs';
const COLLECTIONS = 'src/content/collections.ts';

// The folders of the collections, read from the list in src/content/collections.ts
function collectionFolders() {
	if (!existsSync(COLLECTIONS)) return [];
	return [...readFileSync(COLLECTIONS, 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)]
		.map((match) => join('src/content', match[1]))
		.filter((folder) => existsSync(folder));
}
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date());

function git(...args) {
	try {
		return execFileSync('git', args, { encoding: 'utf8' }).trim();
	} catch {
		return '';
	}
}

function pages(dir = DOCS) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return pages(path);
		return entry.name.endsWith('.md') ? [path] : [];
	});
}

// Front matter is the lines between the first two --- lines
function split(text) {
	const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
	if (!match) return null;
	return { lines: match[1].split('\n'), rest: text.slice(match[0].length) };
}

function getValue(lines, key) {
	const line = lines.find((item) => item.startsWith(`${key}:`));
	return line
		? line
				.slice(key.length + 1)
				.trim()
				.replace(/^['"]|['"]$/g, '')
		: undefined;
}

function setValue(lines, key, value) {
	const line = `${key}: '${value}'`;
	const index = lines.findIndex((item) => item.startsWith(`${key}:`));
	if (index === -1) lines.push(line);
	else lines[index] = line;
}

function setNumber(lines, key, value) {
	const line = `${key}: ${value}`;
	const index = lines.findIndex((item) => item.startsWith(`${key}:`));
	if (index === -1) lines.push(line);
	else lines[index] = line;
}

/**
 * Both dates come from git, so they are always right and a wrong one is corrected on the next run.
 * created: the date of the file's first commit (today if it has never been committed).
 * updated: today if the file has uncommitted changes, otherwise the date of its last commit.
 * revisions: how many commits changed the file, plus one if it has uncommitted changes.
 * These are saved in each page's front matter, so the site build never needs git.
 */
function dates() {
	// A shallow clone only knows the last few commits, which would give wrong dates
	if (git('rev-parse', '--is-shallow-repository') === 'true') {
		console.error(
			'This is a shallow clone, so git dates would be wrong. Run: git fetch --unshallow'
		);
		process.exit(1);
	}

	let changed = 0;

	const collected = collectionFolders().flatMap((folder) => pages(folder));
	for (const file of [...pages(), ...collected]) {
		const parts = split(readFileSync(file, 'utf8'));
		if (!parts) {
			console.warn(`${file}: no front matter, skipped`);
			continue;
		}

		const edited = git('status', '--porcelain', '--', file) !== '';
		const firstCommit = git(
			'log',
			'--follow',
			'--diff-filter=A',
			'--format=%cd',
			'--date=short',
			'--',
			file
		)
			.split('\n')
			.at(-1);
		const commits = git('log', '--follow', '--format=%h', '--', file)
			.split('\n')
			.filter(Boolean).length;
		const lastCommit = git('log', '-1', '--format=%cd', '--date=short', '--', file);

		const created = firstCommit || getValue(parts.lines, 'created') || today;
		let updated = edited ? today : lastCommit || getValue(parts.lines, 'updated') || created;
		if (updated < created) updated = created;

		const before = parts.lines.join('\n');
		setValue(parts.lines, 'created', created);
		setValue(parts.lines, 'updated', updated);
		setNumber(parts.lines, 'revisions', commits + (edited ? 1 : 0));

		if (parts.lines.join('\n') !== before) {
			writeFileSync(file, `---\n${parts.lines.join('\n')}\n---\n${parts.rest}`);
			console.log(`${file}: created ${created}, updated ${updated}, revisions saved`);
			changed++;
		}
	}

	console.log(changed === 0 ? 'All dates are up to date.' : `${changed} page(s) updated.`);
}

function newPage(slug, title) {
	if (!slug || !title || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(slug)) {
		console.error('Usage: npm run docs:new -- <section>/<page-name> "Page title"');
		console.error('Example: npm run docs:new -- how-to/my-guide "My guide"');
		process.exit(1);
	}

	const [section] = slug.split('/');
	if (!existsSync(join(DOCS, section))) {
		console.error(`There is no "${section}" folder. Check the sections in ${DOCS}/sections.ts.`);
		process.exit(1);
	}

	const file = join(DOCS, `${slug}.md`);
	if (existsSync(file)) {
		console.error(`${file} already exists.`);
		process.exit(1);
	}

	const quoted = /[:#'"]/.test(title) ? JSON.stringify(title) : title;
	writeFileSync(
		file,
		`---
title: ${quoted}
description: One line that says what the page is for.
order: 99
level: beginner
volatility: medium
status: needs-review
created: '${today}'
updated: '${today}'
---

Write the page here.
`
	);
	console.log(`Created ${file}`);
}

const [command, ...args] = process.argv.slice(2);

if (command === 'dates') dates();
else if (command === 'new') newPage(args[0], args.slice(1).join(' '));
else {
	console.error('Commands: dates, new');
	process.exit(1);
}
