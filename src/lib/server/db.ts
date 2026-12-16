// The connection to our Neon Postgres database. Server code only: it holds the database password,
// so it can never be sent to the browser.
import { DATABASE_URL, DATABASE_URL_POOLED } from '$app/env/private';
import pg from 'pg';

// A pool keeps a few connections open and reuses them, which is faster than connecting again on
// every request. We make it the first time it is asked for.
let pool: pg.Pool | undefined;

// Returns the pool. It uses Neon's pooled address when there is one, because the pooler suits many
// short requests, such as a site on Vercel. Otherwise it uses the direct address.
export function getPool(): pg.Pool {
	const connectionString = DATABASE_URL_POOLED || DATABASE_URL;
	if (!connectionString) throw new Error('DATABASE_URL is not set');
	pool ??= new pg.Pool({ connectionString, max: 3 });
	return pool;
}
