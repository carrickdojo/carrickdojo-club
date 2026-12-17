// Deleting an account has a waiting time, so a mistake can be undone. Server code only, because it
// talks to the database. The account is really removed later, by `pnpm run accounts:purge`.
import { getPool } from '#lib/server/db.ts';

// How many days a member has to change their mind. The purge script only removes an account after
// this long. (This is a club rule, so it will move to the club settings pages later.)
export const GRACE_DAYS = 28;

// When the account will be deleted, or undefined if no deletion has been asked for
export async function getDeletion(userId: string): Promise<Date | undefined> {
	const { rows } = await getPool().query<{ purge_after: Date }>(
		'select purge_after from account_deletion where user_id = $1',
		[userId]
	);
	return rows[0]?.purge_after;
}

// Starts the countdown. Asking twice keeps the first date.
export async function requestDeletion(userId: string): Promise<void> {
	await getPool().query(
		`insert into account_deletion (user_id, purge_after)
		 values ($1, now() + make_interval(days => $2))
		 on conflict (user_id) do nothing`,
		[userId, GRACE_DAYS]
	);
}

// Stops the countdown. The account carries on as before.
export async function cancelDeletion(userId: string): Promise<void> {
	await getPool().query('delete from account_deletion where user_id = $1', [userId]);
}
