// Which challenges a member has finished. Server code only, because it talks to the database. It is
// the same for every kind of challenge: a challenge is known by its set's id and its own id, and the
// terminal sets (src/content/challenges.json) and the Python sets (src/content/python-challenges.json)
// never share a set id. A challenge, once done, stays done.
import { getPool } from '#lib/server/db.ts';

// The ids of the challenges this member has finished in each of these sets (a set with none is
// missing from the answer)
export async function getDoneChallenges(
	userId: string,
	setIds: string[]
): Promise<Map<string, string[]>> {
	const done = new Map<string, string[]>();
	if (setIds.length === 0) return done;
	const { rows } = await getPool().query<{ set_id: string; challenge_id: string }>(
		'select set_id, challenge_id from challenge_done where user_id = $1 and set_id = any($2::text[]) order by done_at',
		[userId, setIds]
	);
	for (const row of rows) done.set(row.set_id, [...(done.get(row.set_id) ?? []), row.challenge_id]);
	return done;
}

// Saves these challenges of one set as done. One already done is left as it is.
export async function saveDoneChallenges(
	userId: string,
	setId: string,
	challengeIds: string[]
): Promise<void> {
	if (challengeIds.length === 0) return;
	await getPool().query(
		`insert into challenge_done (user_id, set_id, challenge_id)
		 select $1, $2, unnest($3::text[])
		 on conflict do nothing`,
		[userId, setId, challengeIds]
	);
}
