// Gives a member a role, or ends one. There is no admin screen yet, so the webmaster runs this from
// the project folder:
//   pnpm run roles:grant <email> <role>     for example: pnpm run roles:grant me@example.com webmaster
//   pnpm run roles:end <email> <role>       ends the role (the history is kept)
// The roles are listed in src/lib/roles.ts. It needs DATABASE_URL (the direct address) in
// .env.local, and the tables from `pnpm run db:migrate`. Node reads the .ts file directly, which
// needs Node 22.18 or newer.
import pg from 'pg';
import { ROLES, isRole } from '../src/lib/roles.ts';

const [command, emailArg, role] = process.argv.slice(2);

if ((command !== 'grant' && command !== 'end') || !emailArg || !role) {
	console.error(
		'Usage: pnpm run roles:grant <email> <role>   or   pnpm run roles:end <email> <role>'
	);
	process.exit(1);
}
if (!isRole(role)) {
	console.error(`Roles: "${role}" is not a role. Use one of: ${ROLES.map((r) => r.id).join(', ')}`);
	process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Roles: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}
const email = emailArg.trim().toLowerCase();

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	const { rows } = await pool.query('select id from "user" where lower(email) = $1', [email]);
	if (rows.length === 0) {
		console.error(`Roles: no account has the email ${email}.`);
		process.exitCode = 1;
	} else if (command === 'grant') {
		// The unique index lets a person hold a role only once at a time, so "do nothing" means they
		// already have it. `granted_by` stays empty: this script is the webmaster at the keyboard.
		const result = await pool.query(
			'insert into role_grant (user_id, role) values ($1, $2) on conflict do nothing',
			[rows[0].id, role]
		);
		console.log(
			result.rowCount ? `Roles: ${email} is now ${role}.` : `Roles: ${email} already has ${role}.`
		);
	} else {
		const result = await pool.query(
			'update role_grant set ended_at = now() where user_id = $1 and role = $2 and ended_at is null',
			[rows[0].id, role]
		);
		console.log(
			result.rowCount
				? `Roles: ${role} ended for ${email}.`
				: `Roles: ${email} does not have ${role}.`
		);
	}
} catch (err) {
	// The message never holds the database password
	console.error('Roles failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
