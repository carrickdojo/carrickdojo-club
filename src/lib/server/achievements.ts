// The achievements a member has unlocked. Server code only, because it talks to the database.
import { findAchievement } from '#lib/achievements.ts';
import { getPool } from '#lib/server/db.ts';

export type Unlocked = { id: string; awardedAt: string };

// The achievements the member holds now, newest first. One that was taken back is not included.
// Anything in the database that is no longer on our list is ignored.
export async function getAchievements(userId: string): Promise<Unlocked[]> {
	const { rows } = await getPool().query<{ achievement: string; awarded_at: Date }>(
		'select achievement, awarded_at from achievement_award where user_id = $1 and revoked_at is null order by awarded_at desc',
		[userId]
	);
	return rows
		.filter((row) => findAchievement(row.achievement))
		.map((row) => ({ id: row.achievement, awardedAt: row.awarded_at.toISOString() }));
}
