// Other members, as a mentor sees them when giving awards: nickname and avatar only. No real
// name, no email. Server code only, because it talks to the database.
import { cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
import { getPool } from '#lib/server/db.ts';

export type Member = { id: string; nickname: string; avatar: AvatarConfig };

type Row = { user_id: string; nickname: string; avatar: unknown };

const toMember = (row: Row): Member => ({
	id: row.user_id,
	nickname: row.nickname,
	avatar: cleanAvatar(row.avatar)
});

// Everyone with a profile except the person asking, by nickname. A member gets a profile the first
// time they open their own page, so someone who has never done that is not in the list yet.
export async function listMembers(exceptUserId: string): Promise<Member[]> {
	const { rows } = await getPool().query<Row>(
		'select user_id, nickname, avatar from profile where user_id <> $1 order by lower(nickname) limit 500',
		[exceptUserId]
	);
	return rows.map(toMember);
}

// One member by their id, or undefined if there is no such profile
export async function getMember(id: string): Promise<Member | undefined> {
	const { rows } = await getPool().query<Row>(
		'select user_id, nickname, avatar from profile where user_id = $1',
		[id]
	);
	return rows[0] ? toMember(rows[0]) : undefined;
}
