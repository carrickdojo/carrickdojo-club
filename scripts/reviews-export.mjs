// Writes the reviews made on the site into the review log, src/content/reviews.md, which the build
// reads. This is how approvals reach the live site: the webmaster runs it from the project folder,
// looks at the change with `git diff`, commits it and merges, and the next build shows the badges
// and lets the pages go public. Run it:
//   pnpm run reviews:export            writes the log
//   pnpm run reviews:export --force    writes it even if that drops entries only the file has
// The log holds the page, the day, the kind of approver, the outcome and a fingerprint of the page
// text. It holds no names and no notes, because the repository is public. It needs DATABASE_URL
// (the direct address) in .env.local, and the tables from `pnpm run db:migrate`.
import { writeFileSync } from 'node:fs';
import pg from 'pg';
import { LOG_FILE, readLog } from './review-log.mjs';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Reviews export: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}
const force = process.argv.includes('--force');

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	// The day is the day in Ireland, as in the old log
	const { rows } = await pool.query(
		`select page, page_hash, role, outcome,
		        to_char(reviewed_at at time zone 'Europe/Dublin', 'YYYY-MM-DD') as day
		 from doc_review order by reviewed_at, id`
	);
	if (rows.length === 0) {
		console.error('Reviews export: the database has no reviews, so nothing was written.');
		process.exit(1);
	}

	// The same entries as the file holds, so we can see if the file has any the database lacks
	const key = (entry) => [entry.page, entry.date, entry.role, entry.outcome].join('|');
	const exported = new Set(rows.map((row) => key({ ...row, date: row.day })));
	const onlyInFile = readLog().filter((entry) => !exported.has(key(entry)));
	if (onlyInFile.length > 0 && !force) {
		console.error(
			`Reviews export: ${LOG_FILE} has ${onlyInFile.length} entries the database lacks:`
		);
		for (const entry of onlyInFile) console.error(`  ${entry.page} (${entry.date}, ${entry.role})`);
		console.error(
			'Nothing was written. Run `pnpm run reviews:import` to keep them, or use --force.'
		);
		process.exit(1);
	}

	const lines = rows.flatMap((row) => [
		`  - page: ${row.page}`,
		`    date: '${row.day}'`,
		`    role: ${row.role}`,
		`    outcome: ${row.outcome}`,
		...(row.page_hash ? [`    hash: ${row.page_hash}`] : [])
	]);
	writeFileSync(
		LOG_FILE,
		[
			'---',
			'# The review log. Made by `pnpm run reviews:export` from the reviews on the site: do not',
			'# edit it by hand, because the next export replaces it. See the docs page "Review a docs page".',
			'reviews:',
			...lines,
			'---',
			'',
			'This file is the log of every docs review. The site reads it when it is built.',
			''
		].join('\n')
	);
	console.log(
		`Reviews export: wrote ${rows.length} reviews to ${LOG_FILE}. Check it with git diff.`
	);
} catch (err) {
	// The message never holds the database password
	console.error('Reviews export failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
