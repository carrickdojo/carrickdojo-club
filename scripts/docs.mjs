// Docs helper. Run it from the project folder with pnpm:
//   pnpm run docs:dates                                    fills in created, updated and revisions
//   pnpm run docs:new -- how-to/my-guide "My guide"        makes a new page with good defaults
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentFiles, getValue, readPage } from './content-files.mjs';

// Where the docs pages live. `docs:new` makes new pages here.
const DOCS = 'src/content/docs';
// Today's date as YYYY-MM-DD, in Dublin time, so a late-night run still gets the right day
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date());

// Runs a git command and gives back what it printed. If git fails (for example the file has no
// history yet) it gives back an empty string instead of stopping.
function git(...args) {
	try {
		return execFileSync('git', args, { encoding: 'utf8' }).trim();
	} catch {
		return '';
	}
}

// Sets a text setting in the front matter lines, such as created: '2026-11-29'.
// It replaces the line if the setting exists, otherwise adds it at the end.
function setValue(lines, key, value) {
	const line = `${key}: '${value}'`;
	const index = lines.findIndex((item) => item.startsWith(`${key}:`));
	if (index === -1) lines.push(line);
	else lines[index] = line;
}

// The same as setValue, but for a number, which is written without quotes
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
 * revisions: how many commits changed the file. Saving a new number is itself a change that you
 * will commit, and that commit counts too, so a number this script writes is the commit count plus
 * one. A clean page that already says the count, or the count plus one, is left alone. Without
 * this, every run-and-commit would add one to every page for ever.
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

	for (const file of contentFiles()) {
		const parts = readPage(file);
		if (parts.missing) {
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
		// The number already saved, and whether it is one we would accept as correct
		const saved = Number(getValue(parts.lines, 'revisions'));
		const settled = !edited && (saved === commits || saved === commits + 1);
		setNumber(parts.lines, 'revisions', settled ? saved : commits + 1);

		if (parts.lines.join('\n') !== before) {
			writeFileSync(file, `---\n${parts.lines.join('\n')}\n---\n${parts.rest}`);
			console.log(`${file}: created ${created}, updated ${updated}, revisions saved`);
			changed++;
		}
	}

	console.log(changed === 0 ? 'All dates are up to date.' : `${changed} page(s) updated.`);
}

// Makes a new, unpublished docs page. `slug` is '<section>/<page-name>', for example
// 'how-to/my-guide'. It stops if the slug is badly formed, the section doesn't exist, or the
// file already exists, so it can never overwrite a page.
function newPage(slug, title) {
	if (!slug || !title || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(slug)) {
		console.error('Usage: pnpm run docs:new -- <section>/<page-name> "Page title"');
		console.error('Example: pnpm run docs:new -- how-to/my-guide "My guide"');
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
	mkdirSync(join(DOCS, section), { recursive: true });
	writeFileSync(
		file,
		`---
title: ${quoted}
description: One line that says what the page is for.
order: 99
level: beginner
volatility: medium
status: needs-review
published: false
created: '${today}'
updated: '${today}'
---

Write the page here.
`
	);
	console.log(`Created ${file}`);
}

// Which command was asked for: `pnpm run docs:dates` or `pnpm run docs:new -- ...`
const [command, ...args] = process.argv.slice(2);

if (command === 'dates') dates();
else if (command === 'new') newPage(args[0], args.slice(1).join(' '));
else {
	console.error('Commands: dates, new');
	process.exit(1);
}
