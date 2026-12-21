// The achievements a member has unlocked. Server code only, because it talks to the database.
import { ACHIEVEMENTS, findAchievement } from '#lib/achievements.ts';
import { getPool } from '#lib/server/db.ts';
import { addAchievementEvidence } from '#lib/server/outcomes.ts';

export type Unlocked = { id: string; awardedAt: string; pinned: boolean };

// How many achievements a member can pin as favourites
export const MAX_PINNED = 3;

// The achievements the member holds now, newest first. One that was taken back is not included.
// Anything in the database that is no longer on our list is ignored.
export async function getAchievements(userId: string): Promise<Unlocked[]> {
	const { rows } = await getPool().query<{
		achievement: string;
		awarded_at: Date;
		pinned: boolean;
	}>(
		'select achievement, awarded_at, pinned from achievement_award where user_id = $1 and revoked_at is null order by awarded_at desc',
		[userId]
	);
	return rows
		.filter((row) => findAchievement(row.achievement))
		.map((row) => ({
			id: row.achievement,
			awardedAt: row.awarded_at.toISOString(),
			pinned: row.pinned
		}));
}

// The achievements the member has earned but has not seen the celebration for yet, oldest first (so
// they are shown in the order they were earned)
export async function getUncelebrated(
	userId: string
): Promise<{ id: string; awardedAt: string }[]> {
	const { rows } = await getPool().query<{ achievement: string; awarded_at: Date }>(
		'select achievement, awarded_at from achievement_award where user_id = $1 and revoked_at is null and not celebrated order by awarded_at asc',
		[userId]
	);
	return rows
		.filter((row) => findAchievement(row.achievement))
		.map((row) => ({ id: row.achievement, awardedAt: row.awarded_at.toISOString() }));
}

// Marks these achievements as celebrated, for this member only
export async function markCelebrated(userId: string, ids: string[]): Promise<void> {
	if (ids.length === 0) return;
	await getPool().query(
		'update achievement_award set celebrated = true where user_id = $1 and achievement = any($2::text[]) and revoked_at is null',
		[userId, ids]
	);
}

// Pins or unpins one of the member's own achievements. Gives back "ok", "not-held" (they don't have
// it) or "too-many" (already at the limit).
export async function setPinned(
	userId: string,
	id: string,
	pinned: boolean
): Promise<'ok' | 'not-held' | 'too-many'> {
	const pool = getPool();
	if (pinned) {
		const { rows } = await pool.query<{ count: string }>(
			'select count(*) from achievement_award where user_id = $1 and revoked_at is null and pinned and achievement <> $2',
			[userId, id]
		);
		if (Number(rows[0].count) >= MAX_PINNED) return 'too-many';
	}
	const result = await pool.query(
		'update achievement_award set pinned = $3 where user_id = $1 and achievement = $2 and revoked_at is null',
		[userId, id, pinned]
	);
	return (result.rowCount ?? 0) > 0 ? 'ok' : 'not-held';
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
	const given = (result.rowCount ?? 0) > 0;
	// What it counts towards in the stats (see outcome_evidence)
	if (given) await addAchievementEvidence(userId, achievement);
	return given;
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
