// What a member has done that counts towards a Leaving Certificate Computer Science outcome, kept in
// the `outcome_evidence` table (see scripts/db-migrate.mjs). Server code only. Only the member's own
// rows are ever read: no page or report lists other members' evidence. The same writes are done by
// scripts/outcome-evidence.mjs for the command-line scripts, so keep the two alike.
import { findAchievement } from '#lib/achievements.ts';
import { splitRef } from '#lib/outcomes.ts';
import type { Evidence } from '#lib/stats.ts';
import { getPool } from '#lib/server/db.ts';

// Records the outcomes this achievement covers for the member (none if it has no tags). Safe to
// repeat. Never throws: the award has been given already, and `pnpm run stats:rebuild` puts right
// anything missed here.
export async function addAchievementEvidence(userId: string, achievementId: string): Promise<void> {
	try {
		for (const ref of findAchievement(achievementId)?.outcomes ?? []) {
			const { spec, outcome } = splitRef(ref);
			await getPool().query(
				`insert into outcome_evidence (user_id, spec, outcome, source, source_id)
				 values ($1, $2, $3, 'achievement', $4) on conflict do nothing`,
				[userId, spec, outcome, achievementId]
			);
		}
	} catch {
		// Nothing to do: a rebuild fixes it
	}
}

// All of the member's evidence, oldest first
export async function getEvidence(userId: string): Promise<Evidence[]> {
	const { rows } = await getPool().query<{
		spec: string;
		outcome: string;
		source: string;
		source_id: string;
		earned_at: Date;
	}>(
		'select spec, outcome, source, source_id, earned_at from outcome_evidence where user_id = $1 order by earned_at asc',
		[userId]
	);
	return rows.map((row) => ({
		spec: row.spec,
		outcome: row.outcome,
		source: row.source,
		sourceId: row.source_id,
		earnedAt: row.earned_at.toISOString()
	}));
}
