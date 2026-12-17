// Makes an account, because the site has no public sign-up. The webmaster runs this from the
// project folder:
//   pnpm run accounts:create <email> "<Name>"     for example: pnpm run accounts:create me@example.com "Sam Mentor"
// It gives the account a random password and shows it ONCE. Tell the person to open
// "Forgot your password?" on the sign-in page and choose their own, then they can ignore this one.
// It needs DATABASE_URL (the direct address) in .env.local, and the tables from
// `pnpm run auth:migrate`. Node reads the .ts file directly, which needs Node 22.18 or newer.
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { createAuth } from '../src/lib/server/auth-config.ts';

const [emailArg, nameArg] = process.argv.slice(2);
const email = (emailArg ?? '').trim().toLowerCase();
const name = (nameArg ?? '').trim();

if (!email || !name) {
	console.error('Usage: pnpm run accounts:create <email> "<Name>"');
	process.exit(1);
}
// The same simple checks as the old sign-up page
if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
	console.error('Accounts: that does not look like an email address.');
	process.exit(1);
}
if (name.length > 100) {
	console.error('Accounts: the name is too long (100 characters at most).');
	process.exit(1);
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Accounts: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	const existing = await pool.query('select 1 from "user" where lower(email) = $1', [email]);
	if (existing.rowCount) {
		console.error('Accounts: an account with that email already exists.');
		process.exit(1);
	}

	// Our own copy of the sign-in system, with sign-up switched on for this one run. The secret is
	// not used, because this script never signs anyone in.
	const auth = createAuth({
		database: pool,
		secret: 'not-used-by-this-script-only-makes-accounts',
		baseURL: 'http://localhost:5173',
		allowSignUp: true
	});
	// 16 random characters, which is more than the 8 the site asks for
	const password = randomBytes(12).toString('base64url');
	await auth.api.signUpEmail({ body: { name, email, password } });

	console.log(`Accounts: made an account for ${email}.`);
	console.log(`Password (shown once, not saved anywhere): ${password}`);
	console.log('Tell them to use "Forgot your password?" on the sign-in page to choose their own.');
} catch (err) {
	// The message never holds the password or the database address
	console.error('Accounts: failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
