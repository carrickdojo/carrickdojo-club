// Makes the account tables in Neon: user, session, account and verification. Safe to run again:
// it only makes what is missing. Run it with: pnpm run auth:migrate
//
// It needs DATABASE_URL (the direct address) in .env.local. It reuses the settings the site uses
// (src/lib/server/auth-config.ts), so the tables always match the site. Node reads that .ts file
// directly, which needs Node 22.18 or newer.
import { getMigrations } from 'better-auth/db/migration';
import pg from 'pg';
import { createAuth } from '../src/lib/server/auth-config.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('Auth migrate: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	// The secret is not used here, because this script never signs anyone in. Better Auth only
	// needs some value, so we give it a placeholder.
	const auth = createAuth({
		database: pool,
		secret: 'not-used-by-this-script-only-makes-tables',
		baseURL: 'http://localhost:5173'
	});

	// Works out which tables and columns are missing, then makes them
	const { runMigrations, toBeCreated, toBeAdded } = await getMigrations(auth.options);
	if (toBeCreated.length === 0 && toBeAdded.length === 0) {
		console.log('Auth migrate: the tables are already up to date.');
	} else {
		await runMigrations();
		const tables = [...toBeCreated, ...toBeAdded].map((table) => table.table);
		console.log(`Auth migrate: done. Made or changed: ${[...new Set(tables)].join(', ')}.`);
	}
} catch (err) {
	// The message never holds the database password
	console.error('Auth migrate failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
