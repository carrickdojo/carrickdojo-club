// Deletes accounts whose waiting time is over, for good. A member asks for deletion on their
// account page, and the account stays for 28 days in case they change their mind. There is no
// automatic job yet, so the webmaster runs this from the project folder:
//   pnpm run accounts:purge            shows which accounts are due (changes nothing)
//   pnpm run accounts:purge --delete   deletes them, and everything that belongs to them
// Deleting the account removes the profile, roles, belts, achievements, outcome evidence and sign-ins with it.
// Awards the person gave to others stay, with the giver left empty. There is no undo.
// It needs DATABASE_URL (the direct address) in .env.local, and the tables from `pnpm run db:migrate`.
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Purge: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}
const reallyDelete = process.argv.includes('--delete');

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	const { rows } = await pool.query(
		`select d.user_id, u.email, d.requested_at, d.purge_after
		 from account_deletion d join "user" u on u.id = d.user_id
		 where d.purge_after <= now() order by d.purge_after`
	);
	if (rows.length === 0) console.log('Purge: no account is due for deletion.');
	for (const row of rows) {
		console.log(`Due: ${row.email} (asked ${row.requested_at.toISOString().slice(0, 10)})`);
		if (reallyDelete) {
			await pool.query('delete from "user" where id = $1', [row.user_id]);
			// A sound the member shared stays in the library (credited to "a ninja") if it was approved.
			// One that was waiting, sent back or turned down has no maker now, so it goes.
			await pool.query(
				"delete from sound_submission where user_id is null and status <> 'approved'"
			);
			console.log('  deleted.');
		}
	}
	if (rows.length > 0 && !reallyDelete) {
		console.log('Nothing was deleted. To delete these accounts for good, run it with --delete.');
	}
} catch (err) {
	// The message never holds the database password
	console.error('Purge failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
