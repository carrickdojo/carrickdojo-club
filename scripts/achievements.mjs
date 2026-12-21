// Gives a ninja an achievement, or takes one back after a mistake. There is no mentor screen yet,
// so the webmaster runs this from the project folder:
//   pnpm run achievements:award <email> <id>     e.g. pnpm run achievements:award me@example.com bug-squasher
//   pnpm run achievements:revoke <email> <id>    takes it back (the history is kept)
// The achievements are listed in src/content/achievements.json. It needs DATABASE_URL (the direct
// address) in .env.local, and the tables from `pnpm run db:migrate`.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { addEvidence, loadTags, removeEvidence } from './outcome-evidence.mjs';

const [command, emailArg, id] = process.argv.slice(2);

if ((command !== 'award' && command !== 'revoke') || !emailArg || !id) {
	console.error(
		'Usage: pnpm run achievements:award <email> <id>   or   pnpm run achievements:revoke <email> <id>'
	);
	process.exit(1);
}
const { achievements } = JSON.parse(readFileSync('src/content/achievements.json', 'utf8'));
if (!achievements.some((achievement) => achievement.id === id)) {
	console.error(
		`Achievements: "${id}" is not an achievement. Use one of: ${achievements.map((a) => a.id).join(', ')}`
	);
	process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Achievements: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}
const email = emailArg.trim().toLowerCase();

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	const { rows } = await pool.query('select id from "user" where lower(email) = $1', [email]);
	if (rows.length === 0) {
		console.error(`Achievements: no account has the email ${email}.`);
		process.exitCode = 1;
	} else if (command === 'award') {
		// The unique index lets a ninja hold an achievement only once at a time, so "do nothing"
		// means they already have it. `awarded_by` stays empty: this is the webmaster at the keyboard.
		const result = await pool.query(
			'insert into achievement_award (user_id, achievement) values ($1, $2) on conflict do nothing',
			[rows[0].id, id]
		);
		// What it counts towards in the stats (see outcome_evidence)
		if (result.rowCount) await addEvidence(pool, rows[0].id, id, new Date(), loadTags());
		console.log(
			result.rowCount
				? `Achievements: ${email} now has "${id}".`
				: `Achievements: ${email} already has "${id}".`
		);
	} else {
		const result = await pool.query(
			'update achievement_award set revoked_at = now() where user_id = $1 and achievement = $2 and revoked_at is null',
			[rows[0].id, id]
		);
		if (result.rowCount) await removeEvidence(pool, rows[0].id, id);
		console.log(
			result.rowCount
				? `Achievements: "${id}" was taken back from ${email}.`
				: `Achievements: ${email} does not have "${id}".`
		);
	}
} catch (err) {
	// The message never holds the database password
	console.error('Achievements failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
