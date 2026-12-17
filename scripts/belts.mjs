// Awards a belt to a ninja, or takes one back after a mistake. There is no mentor screen yet, so
// the webmaster runs this from the project folder:
//   pnpm run belts:award <email> <belt>     for example: pnpm run belts:award me@example.com white
//   pnpm run belts:revoke <email> <belt>    takes the belt back (the history is kept)
// The belts are listed in src/lib/belts.ts. It needs DATABASE_URL (the direct address) in
// .env.local, and the tables from `pnpm run db:migrate`. Node reads the .ts file directly, which
// needs Node 22.18 or newer.
import pg from 'pg';
import { BELTS, isBelt } from '../src/lib/belts.ts';

const [command, emailArg, belt] = process.argv.slice(2);

if ((command !== 'award' && command !== 'revoke') || !emailArg || !belt) {
	console.error(
		'Usage: pnpm run belts:award <email> <belt>   or   pnpm run belts:revoke <email> <belt>'
	);
	process.exit(1);
}
if (!isBelt(belt)) {
	console.error(`Belts: "${belt}" is not a belt. Use one of: ${BELTS.map((b) => b.id).join(', ')}`);
	process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Belts: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}
const email = emailArg.trim().toLowerCase();

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	const { rows } = await pool.query('select id from "user" where lower(email) = $1', [email]);
	if (rows.length === 0) {
		console.error(`Belts: no account has the email ${email}.`);
		process.exitCode = 1;
	} else if (command === 'award') {
		// The unique index lets a ninja hold a belt only once at a time, so "do nothing" means they
		// already have it. `awarded_by` stays empty: this script is the webmaster at the keyboard.
		const result = await pool.query(
			'insert into belt_award (user_id, belt) values ($1, $2) on conflict do nothing',
			[rows[0].id, belt]
		);
		console.log(
			result.rowCount
				? `Belts: ${email} now has the ${belt} belt.`
				: `Belts: ${email} already has the ${belt} belt.`
		);
	} else {
		const result = await pool.query(
			'update belt_award set revoked_at = now() where user_id = $1 and belt = $2 and revoked_at is null',
			[rows[0].id, belt]
		);
		console.log(
			result.rowCount
				? `Belts: the ${belt} belt was taken back from ${email}.`
				: `Belts: ${email} does not have the ${belt} belt.`
		);
	}
} catch (err) {
	// The message never holds the database password
	console.error('Belts failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
