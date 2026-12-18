// Projects handed in for an achievement, a belt, or to present. Server code only, because it talks
// to the database.
//
// The rules (written once, here):
// - Only the owner can hand a project in, and what is kept is a copy (snapshot) of it, so what a
//   mentor looks at can't change afterwards.
// - A member can have 10 waiting at once, and the same project can't be waiting twice for the same thing.
// - Mentors (people who may give awards) decide. Nobody decides their own.
// - Approving an achievement or belt gives it, recorded as given by the mentor.
// - Presenting is marked by a mentor, and gives the "Showed it off" achievement.
import { cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
import { findAchievement } from '#lib/achievements.ts';
import { isBelt } from '#lib/belts.ts';
import {
	isTarget,
	MAX_PENDING,
	NOTE_MAX,
	type SubmissionStatus,
	type SubmissionTarget
} from '#lib/submissions.ts';
import { thumbnailFor, type Thumbnail } from '#lib/thumbnail.ts';
import { awardAchievement, getAchievements } from '#lib/server/achievements.ts';
import { awardBelt, getBelts } from '#lib/server/belts.ts';
import { getPool } from '#lib/server/db.ts';
import { isProjectId } from '#lib/server/projects.ts';

export type Submission = {
	id: string;
	projectId: string | null;
	title: string;
	kind: string;
	target: SubmissionTarget;
	targetId: string | null;
	note: string;
	status: SubmissionStatus;
	decisionNote: string;
	createdAt: string;
	thumbnail?: Thumbnail;
	// Who handed it in (shown to mentors; a nickname only)
	owner?: { id: string; nickname: string; avatar: AvatarConfig };
};

type Row = {
	id: string;
	project_id: string | null;
	title: string;
	kind: string;
	target: string;
	target_id: string | null;
	note: string;
	status: string;
	decision_note: string;
	created_at: Date;
	data?: unknown;
	user_id?: string;
	nickname?: string;
	avatar?: unknown;
};

function toSubmission(row: Row, withData: boolean): Submission {
	return {
		id: row.id,
		projectId: row.project_id,
		title: row.title,
		kind: row.kind,
		target: isTarget(row.target) ? row.target : 'presentation',
		targetId: row.target_id,
		note: row.note,
		status: row.status as SubmissionStatus,
		decisionNote: row.decision_note,
		createdAt: row.created_at.toISOString(),
		thumbnail: withData ? thumbnailFor(row.kind, row.data) : undefined,
		owner: row.user_id
			? {
					id: row.user_id,
					nickname: row.nickname ?? 'A member',
					avatar: cleanAvatar(row.avatar)
				}
			: undefined
	};
}

const COLUMNS = `s.id, s.project_id, s.title, s.kind, s.target, s.target_id, s.note, s.status,
	s.decision_note, s.created_at`;

// Every submission of the member's projects, newest first (no pictures: the cards have their own)
export async function listOwnSubmissions(userId: string): Promise<Submission[]> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from project_submission s
		  where s.user_id = $1 and s.status <> 'withdrawn'
		  order by s.created_at desc limit 200`,
		[userId]
	);
	return rows.map((row) => toSubmission(row, false));
}

export type HandInResult = 'ok' | 'not-found' | 'limit' | 'duplicate' | 'invalid' | 'held';

// Hands a project in. `targetId` is the achievement or belt (nothing for a presentation).
export async function handIn(
	userId: string,
	projectId: string,
	target: SubmissionTarget,
	targetId: string,
	note: string
): Promise<HandInResult> {
	if (!isProjectId(projectId)) return 'not-found';
	const pool = getPool();
	const found = await pool.query<{ title: string; kind: string; data: unknown }>(
		'select title, kind, data from project where id = $1 and user_id = $2',
		[projectId, userId]
	);
	const project = found.rows[0];
	if (!project) return 'not-found';

	let wanted: string | null = null;
	if (target === 'achievement') {
		const achievement = findAchievement(targetId);
		if (!achievement || achievement.auto) return 'invalid';
		if ((await getAchievements(userId)).some((held) => held.id === achievement.id)) return 'held';
		wanted = achievement.id;
	} else if (target === 'belt') {
		if (!isBelt(targetId)) return 'invalid';
		if ((await getBelts(userId)).includes(targetId)) return 'held';
		wanted = targetId;
	}

	const { rows } = await pool.query<{ made: string }>(
		`with counts as (
		   select count(*) filter (where status = 'pending') as waiting,
		          count(*) filter (where status = 'pending' and project_id = $2 and target = $4
		                            and target_id is not distinct from $5) as same
		     from project_submission where user_id = $1
		 ), added as (
		   insert into project_submission (user_id, project_id, title, kind, data, target, target_id, note)
		   select $1, $2, $3, $6, $7, $4, $5, $8 from counts where waiting < $9 and same = 0
		   returning id
		 )
		 select (select count(*) from added) as made`,
		[
			userId,
			projectId,
			project.title,
			target,
			wanted,
			project.kind,
			JSON.stringify(project.data),
			note.trim().slice(0, NOTE_MAX),
			MAX_PENDING
		]
	);
	if (Number(rows[0].made) === 1) return 'ok';
	// Not added: either too many waiting, or the same one is already waiting
	const check = await pool.query<{ same: string }>(
		`select count(*) as same from project_submission
		  where user_id = $1 and status = 'pending' and project_id = $2 and target = $3
		    and target_id is not distinct from $4`,
		[userId, projectId, target, wanted]
	);
	return Number(check.rows[0].same) > 0 ? 'duplicate' : 'limit';
}

// The owner takes back one that is still waiting
export async function withdraw(userId: string, id: string): Promise<boolean> {
	if (!isProjectId(id)) return false;
	const result = await getPool().query(
		`update project_submission set status = 'withdrawn'
		  where id = $1 and user_id = $2 and status in ('pending', 'changes')`,
		[id, userId]
	);
	return (result.rowCount ?? 0) > 0;
}

// ---- for mentors ----

// What is waiting, oldest first. `presentations` picks the presentation queue or the rest.
export async function listWaiting(presentations: boolean): Promise<Submission[]> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS}, s.data, s.user_id, p.nickname, p.avatar
		   from project_submission s join profile p on p.user_id = s.user_id
		  where s.status = 'pending' and (s.target = 'presentation') = $1
		  order by s.created_at asc limit 100`,
		[presentations]
	);
	return rows.map((row) => toSubmission(row, true));
}

// One submission with its snapshot, for a mentor
export async function getSubmission(
	id: string
): Promise<(Submission & { data: unknown }) | undefined> {
	if (!isProjectId(id)) return undefined;
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS}, s.data, s.user_id, p.nickname, p.avatar
		   from project_submission s join profile p on p.user_id = s.user_id
		  where s.id = $1`,
		[id]
	);
	if (!rows[0]) return undefined;
	return { ...toSubmission(rows[0], true), data: rows[0].data };
}

export type DecideResult = 'ok' | 'not-found' | 'own' | 'already' | 'wrong-kind';

// A mentor decides a waiting submission. 'approve' gives the achievement or belt;
// 'present' marks a presentation as done and gives "Showed it off"; 'changes' sends it back with a
// comment. Nobody can decide their own.
export async function decide(
	mentorId: string,
	id: string,
	action: 'approve' | 'present' | 'changes',
	comment: string
): Promise<DecideResult> {
	const submission = await getSubmission(id);
	if (!submission || !submission.owner) return 'not-found';
	if (submission.owner.id === mentorId) return 'own';
	if (submission.status !== 'pending') return 'already';
	if ((action === 'present') !== (submission.target === 'presentation') && action !== 'changes')
		return 'wrong-kind';

	const status: SubmissionStatus =
		action === 'changes' ? 'changes' : action === 'present' ? 'presented' : 'approved';
	const result = await getPool().query(
		`update project_submission
		    set status = $2, decided_by = $3, decided_at = now(), decision_note = $4
		  where id = $1 and status = 'pending'`,
		[id, status, mentorId, comment.trim().slice(0, NOTE_MAX)]
	);
	if ((result.rowCount ?? 0) === 0) return 'already';

	const memberId = submission.owner.id;
	if (action === 'approve' && submission.target === 'achievement' && submission.targetId) {
		await awardAchievement(memberId, submission.targetId, mentorId);
	} else if (action === 'approve' && submission.target === 'belt' && isBelt(submission.targetId)) {
		await awardBelt(memberId, submission.targetId, mentorId);
	} else if (action === 'present') {
		await awardAchievement(memberId, 'showed-it-off', mentorId);
	}
	return 'ok';
}
