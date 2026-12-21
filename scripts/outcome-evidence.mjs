// Shared by the scripts that give or take back achievements (achievements.mjs) and the one that
// rebuilds the stats (stats-rebuild.mjs): the Leaving Certificate outcomes an achievement covers are
// recorded in the `outcome_evidence` table. The site does the same thing in
// src/lib/server/outcomes.ts (a script cannot import that file), so keep the two alike.
import { readFileSync } from 'node:fs';

// The outcome tags of every achievement, from src/content/achievements.json: id -> [[spec, outcome]]
export function loadTags() {
	const { achievements } = JSON.parse(readFileSync('src/content/achievements.json', 'utf8'));
	const tags = new Map();
	for (const achievement of achievements) {
		tags.set(
			achievement.id,
			(achievement.outcomes ?? []).map((ref) => ref.split(':'))
		);
	}
	return tags;
}

// Records the outcomes this achievement covers. Safe to repeat.
export async function addEvidence(pool, userId, achievementId, earnedAt, tags) {
	for (const [spec, outcome] of tags.get(achievementId) ?? []) {
		await pool.query(
			`insert into outcome_evidence (user_id, spec, outcome, source, source_id, earned_at)
			 values ($1, $2, $3, 'achievement', $4, $5) on conflict do nothing`,
			[userId, spec, outcome, achievementId, earnedAt]
		);
	}
}

// Takes back what this achievement recorded
export async function removeEvidence(pool, userId, achievementId) {
	await pool.query(
		`delete from outcome_evidence where user_id = $1 and source = 'achievement' and source_id = $2`,
		[userId, achievementId]
	);
}
