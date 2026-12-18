// The achievements a member has unlocked. Server code only, because it talks to the database.
import { ACHIEVEMENTS, findAchievement } from '#lib/achievements.ts';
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

// Gives a member an achievement, and records who gave it. If they already hold it, nothing
// changes and this says so, by returning false.
export async function awardAchievement(
	userId: string,
	achievement: string,
	awardedBy: string | null
): Promise<boolean> {
	const result = await getPool().query(
		'insert into achievement_award (user_id, achievement, awarded_by) values ($1, $2, $3) on conflict do nothing',
		[userId, achievement, awardedBy]
	);
	return (result.rowCount ?? 0) > 0;
}

// Gives a member the achievements the site awards on its own for something they just did (the
// ones with this `auto` trigger in src/content/achievements.json). Safe to call every time: each is
// given only once. Never throws, because an award must never break what the member was doing.
export async function awardAuto(userId: string, trigger: string): Promise<void> {
	try {
		for (const achievement of ACHIEVEMENTS.filter((item) => item.auto === trigger)) {
			await awardAchievement(userId, achievement.id, null);
		}
	} catch {
		// Nothing to do: they will get it next time
	}
}
