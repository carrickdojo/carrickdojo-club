// Which belts a member holds right now. Server code only, because it talks to the database.
import { getPool } from '#lib/server/db.ts';
import { isBelt, type BeltId } from '#lib/belts.ts';

// The belts the member holds now. A belt that was revoked is not included. Anything in the
// database that is not on our list is ignored.
export async function getBelts(userId: string): Promise<BeltId[]> {
	const { rows } = await getPool().query<{ belt: string }>(
		'select belt from belt_award where user_id = $1 and revoked_at is null order by awarded_at',
		[userId]
	);
	return rows.map((row) => row.belt).filter(isBelt);
}

// Gives a member a belt, and records who gave it. If they already hold it, nothing changes and
// this says so, by returning false.
export async function awardBelt(userId: string, belt: BeltId, awardedBy: string): Promise<boolean> {
	const result = await getPool().query(
		'insert into belt_award (user_id, belt, awarded_by) values ($1, $2, $3) on conflict do nothing',
		[userId, belt, awardedBy]
	);
	return (result.rowCount ?? 0) > 0;
}
