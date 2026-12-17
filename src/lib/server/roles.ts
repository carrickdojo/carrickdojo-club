// Which roles a member holds right now. Server code only, because it talks to the database.
import { getPool } from '#lib/server/db.ts';
import { isRole, type RoleId } from '#lib/roles.ts';

// The roles the member holds now. A role that has an end date is not included. Anything in the
// database that is not on our list is ignored.
export async function getRoles(userId: string): Promise<RoleId[]> {
	const { rows } = await getPool().query<{ role: string }>(
		'select role from role_grant where user_id = $1 and ended_at is null order by granted_at',
		[userId]
	);
	return rows.map((row) => row.role).filter(isRole);
}
