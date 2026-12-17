// Copies the reviews in the old log (src/content/reviews.md) into the database, once, so the history
// and the freshness badges are kept. Run it from the project folder:
//   pnpm run reviews:import
// It is safe to run again: a review that is already there (same page, date and role) is skipped.
// The imported reviews have no page fingerprint and no reviewer account, because the log has
// neither, so they can't say whether the page has been edited since. It needs DATABASE_URL (the
// direct address) in .env.local, and the tables from `pnpm run db:migrate`.
import pg from 'pg';
import { readLog } from './review-log.mjs';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Reviews import: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}

const entries = readLog();
const pool = new pg.Pool({ connectionString, max: 1 });
try {
	let added = 0;
	for (const entry of entries) {
		const result = await pool.query(
			`insert into doc_review (page, role, outcome, note, source, reviewed_at)
			 select $1, $2, $3, $4, 'reviews.md', $5
			 where not exists (
				select 1 from doc_review
				where source = 'reviews.md' and page = $1 and role = $2 and reviewed_at = $5
			 )`,
			[entry.page, entry.role, entry.outcome, entry.note ?? null, entry.date]
		);
		added += result.rowCount ?? 0;
	}
	console.log(`Reviews import: ${added} added, ${entries.length - added} already there.`);
} catch (err) {
	// The message never holds the database password
	console.error('Reviews import failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
