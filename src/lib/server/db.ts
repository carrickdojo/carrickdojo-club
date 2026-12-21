// The connection to our Neon Postgres database. Server code only: it holds the database password,
// so it can never be sent to the browser.
import { DATABASE_URL, DATABASE_URL_POOLED } from '$app/env/private';
import net from 'node:net';
import pg from 'pg';

// Node gives each database address only 250 ms to answer before it tries the next, and gives up
// when none answers in time. A slow moment (a long route, or Neon waking from idle) then fails the
// whole request. Three seconds is plenty and still fast to give up. See the troubleshooting page.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);

// A pool keeps a few connections open and reuses them, which is faster than connecting again on
// every request. We make it the first time it is asked for.
let pool: pg.Pool | undefined;

// Returns the pool. It uses Neon's pooled address when there is one, because the pooler suits many
// short requests, such as a site on Vercel. Otherwise it uses the direct address.
export function getPool(): pg.Pool {
	const connectionString = DATABASE_URL_POOLED || DATABASE_URL;
	if (!connectionString) throw new Error('DATABASE_URL is not set');
	// `connectionTimeoutMillis` makes a connection that can't be made fail after 10 seconds with a
	// clear error, instead of waiting for ever.
	pool ??= new pg.Pool({ connectionString, max: 3, connectionTimeoutMillis: 10_000 });
	return pool;
}

// Turns an error from the database into a short line for the logs: the kinds of error and their
// codes (such as ETIMEDOUT or ENETUNREACH), and for a connection that tried several addresses, the
// code from each. It never includes an address, a connection string, a name or an email, so the
// log can say why the database could not be reached without saying who was asking.
export function describeDbError(err: unknown): string {
	const parts: string[] = [];
	let current: unknown = err;
	for (let depth = 0; depth < 3 && current instanceof Error; depth++) {
		const code = 'code' in current && typeof current.code === 'string' ? current.code : '';
		parts.push([current.name, code].filter(Boolean).join(' '));
		if ('errors' in current && Array.isArray(current.errors)) {
			const codes = current.errors
				.map((inner: unknown) =>
					inner instanceof Error && 'code' in inner && typeof inner.code === 'string'
						? inner.code
						: ''
				)
				.filter(Boolean);
			if (codes.length) parts.push(`tried ${codes.length} addresses: ${codes.join(', ')}`);
		}
		current = current.cause;
	}
	return parts.length ? parts.join(' <- ') : 'unknown';
}
