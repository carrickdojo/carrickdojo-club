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
