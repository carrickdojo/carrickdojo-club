// Works out a member's My stats from their evidence (the `outcome_evidence` rows): which Leaving
// Certificate Computer Science outcomes they have covered, and how many in each topic and strand.
// Plain code with no database, so the server and the page can both use it. Evidence for another
// specification, or for an outcome that is not in the file, is ignored.
import { ACHIEVEMENTS } from '#lib/achievements.ts';
import type { Achievement } from '#lib/achievements.ts';
import { SPEC, STRANDS, TOPICS } from '#lib/outcomes.ts';
import type { Outcome, Topic } from '#lib/outcomes.ts';

// One piece of evidence: what was done and when. `source` is the kind (today "achievement") and
// `sourceId` which one.
export type Evidence = {
	spec: string;
	outcome: string;
	source: string;
	sourceId: string;
	earnedAt: string;
};

export type OutcomeStat = {
	outcome: Outcome;
	covered: boolean;
	// What covers it, oldest first
	evidence: Evidence[];
};
export type TopicStat = {
	topic: Pick<Topic, 'id' | 'title' | 'blurb' | 'strand'>;
	covered: number;
	total: number;
	outcomes: OutcomeStat[];
};
export type StrandStat = {
	id: string;
	title: string;
	blurb: string;
	covered: number;
	total: number;
	topics: TopicStat[];
};
export type Stats = { covered: number; total: number; strands: StrandStat[] };

export function computeStats(evidence: Evidence[]): Stats {
	const byOutcome = new Map<string, Evidence[]>();
	for (const item of evidence) {
		if (item.spec !== SPEC.id) continue;
		const list = byOutcome.get(item.outcome) ?? [];
		list.push(item);
		byOutcome.set(item.outcome, list);
	}
	const topics: TopicStat[] = TOPICS.map((topic) => {
		const outcomes = topic.outcomes.map((outcome) => {
			const found = (byOutcome.get(outcome.id) ?? []).toSorted((a, b) =>
				a.earnedAt.localeCompare(b.earnedAt)
			);
			return { outcome, covered: found.length > 0, evidence: found };
		});
		return {
			topic: { id: topic.id, title: topic.title, blurb: topic.blurb, strand: topic.strand },
			covered: outcomes.filter((item) => item.covered).length,
			total: outcomes.length,
			outcomes
		};
	});
	const strands = STRANDS.map((strand) => {
		const inStrand = topics.filter((topic) => topic.topic.strand === strand.id);
		return {
			id: strand.id,
			title: strand.title,
			blurb: strand.blurb,
			covered: inStrand.reduce((sum, topic) => sum + topic.covered, 0),
			total: inStrand.reduce((sum, topic) => sum + topic.total, 0),
			topics: inStrand
		};
	});
	return {
		covered: strands.reduce((sum, strand) => sum + strand.covered, 0),
		total: strands.reduce((sum, strand) => sum + strand.total, 0),
		strands
	};
}

// The ids of the achievements whose outcomes a member has covered
export function heldAchievements(topics: TopicStat[]): Set<string> {
	return new Set(
		topics
			.flatMap((topic) => topic.outcomes)
			.flatMap((item) => item.evidence)
			.filter((item) => item.source === 'achievement')
			.map((item) => item.sourceId)
	);
}

// The achievements that would cover this outcome and that the member does not have yet. A secret
// achievement is never offered, so nothing is given away.
export function achievementsFor(ref: string, held: Set<string>): Achievement[] {
	return ACHIEVEMENTS.filter(
		(achievement) =>
			!achievement.secret && !held.has(achievement.id) && achievement.outcomes?.includes(ref)
	);
}

export type Closest = {
	topic: TopicStat;
	strand: string;
	// How many outcomes in the topic are still not covered
	left: number;
	// An achievement that would cover one of them, if there is one
	achievement: Achievement | undefined;
};

// The topic nearest to being full: one an achievement can finish off comes first, then the fewest
// outcomes left, then the fullest. Nothing is returned when every outcome is covered.
export function closest(stats: Stats): Closest | undefined {
	const held = heldAchievements(stats.strands.flatMap((strand) => strand.topics));
	let best: Closest | undefined;
	for (const strand of stats.strands) {
		for (const topic of strand.topics) {
			const missing = topic.outcomes.filter((item) => !item.covered);
			if (missing.length === 0) continue;
			const candidate: Closest = {
				topic,
				strand: strand.id,
				left: missing.length,
				achievement: missing.flatMap((item) => achievementsFor(item.outcome.ref, held))[0]
			};
			if (!best || isCloser(candidate, best)) best = candidate;
		}
	}
	return best;
}

function isCloser(a: Closest, b: Closest): boolean {
	if (Boolean(a.achievement) !== Boolean(b.achievement)) return Boolean(a.achievement);
	if (a.left !== b.left) return a.left < b.left;
	return a.topic.covered / a.topic.total > b.topic.covered / b.topic.total;
}
