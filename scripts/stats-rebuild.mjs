// Rebuilds what the stats show from the achievements members hold: every `outcome_evidence` row that
// came from an achievement is deleted and written again from the awards and the outcome tags in
// src/content/achievements.json. Run it from the project folder:
//   pnpm run stats:rebuild
// Run it once after `pnpm run db:migrate` makes the table (to fill in awards that already exist), and
// again whenever the outcome tags change. It is safe to repeat. Rows from other sources (quizzes,
// later) are left alone. It needs DATABASE_URL (the direct address) in .env.local.
import pg from 'pg';
import { addEvidence, loadTags } from './outcome-evidence.mjs';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Stats rebuild: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}

const tags = loadTags();
const pool = new pg.Pool({ connectionString, max: 1 });
const client = await pool.connect();
try {
	await client.query('begin');
	await client.query(`delete from outcome_evidence where source = 'achievement'`);
	const { rows } = await client.query(
		'select user_id, achievement, awarded_at from achievement_award where revoked_at is null'
	);
	for (const row of rows) {
		await addEvidence(client, row.user_id, row.achievement, row.awarded_at, tags);
	}
	const { rows: counted } = await client.query('select count(*) from outcome_evidence');
	await client.query('commit');
	console.log(
		`Stats rebuild: ${rows.length} awards read, ${counted[0].count} outcome rows now in the table.`
	);
} catch (err) {
	await client.query('rollback');
	// The message never holds the database password
	console.error('Stats rebuild failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	client.release();
	await pool.end();
}
