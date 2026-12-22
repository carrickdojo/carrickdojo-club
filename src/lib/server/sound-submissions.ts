// Sounds that members submit to the sound library, and their review. Server code only, because it
// talks to the database. The rules are written once, here:
// - Only a member's own sound effect project can be submitted, and only as it was last saved.
// - A sound is only its recipe of numbers (see src/lib/sound-effect.ts). Nothing is uploaded.
// - It must last at most LIBRARY_MAX_SECONDS, and a member can have MAX_WAITING waiting at once.
// - A Sound reviewer approves it, sends it back with a note, or turns it down (a note is needed
//   for both of those, so the member learns why). Nobody can review their own sound.
// - When it is approved, the site makes the sound into a WAV file, writes it into the sounds bucket
//   and adds it to the library (see sounds.ts), with the group, tags and description the reviewer
//   chose.
// - A member can withdraw a sound that is waiting (it is gone). They can stop sharing an approved
//   one: it stays in the library, because its licence lets others use it, but it is no longer
//   theirs, so it shows "by a ninja".
// The maker's name is never stored on the sound. Only their choice is, and the nickname is read when
// the sound is shown (see sounds.ts), so a member who changes their nickname or leaves is handled
// correctly.
import { buildSamples, toWav } from '#lib/audio.ts';
import { cleanCredit, type CreditChoice } from '#lib/credit.ts';
import { cleanSoundProject, effectSeconds, type EffectParams } from '#lib/sound-effect.ts';
import {
	MAX_WAITING,
	NOTE_MAX,
	isSoundLicence,
	submitProblem,
	type MySubmission,
	type SoundStatus,
	type WaitingSound
} from '#lib/sound-library.ts';
import { getPool } from '#lib/server/db.ts';
import { checkWords, soundsReady, storeSound, type Words } from '#lib/server/sounds.ts';

type Row = {
	id: string;
	title: string;
	effect: unknown;
	seconds: number;
	licence: string;
	credit: string;
	nickname: string | null;
	status: SoundStatus;
	decision_note: string;
	user_id: string | null;
	created_at: Date;
};

const COLUMNS = `s.id, s.title, s.effect, s.seconds, s.licence, s.credit, p.nickname, s.status,
	s.decision_note, s.user_id, s.created_at`;
const FROM = `sound_submission s left join profile p on p.user_id = s.user_id`;

// What a member sees about the sound they submitted from one project (the latest submission)
export async function latestForProject(
	userId: string,
	projectId: string
): Promise<MySubmission | null> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM} where s.user_id = $1 and s.project_id = $2
		 order by s.created_at desc limit 1`,
		[userId, projectId]
	);
	const row = rows[0];
	if (!row) return null;
	return { id: row.id, status: row.status, licence: row.licence, note: row.decision_note };
}

// Sends a sound effect project in for review. Returns a message if it cannot be done.
export async function submitSound(
	userId: string,
	projectId: string,
	licence: string,
	credit: CreditChoice
): Promise<string | undefined> {
	if (!isSoundLicence(licence)) return 'Choose a licence.';
	const pool = getPool();
	const { rows } = await pool.query<{ title: string; kind: string; data: unknown }>(
		'select title, kind, data from project where id = $1 and user_id = $2',
		[projectId, userId]
	);
	const project = rows[0];
	if (!project || project.kind !== 'sound') return 'Only your own sound effects can be submitted.';
	const effect: EffectParams = cleanSoundProject(project.data).effect;
	const problem = submitProblem(effect);
	if (problem) return problem;

	const { rows: waiting } = await pool.query<{ project_open: boolean; waiting: string }>(
		`select bool_or(project_id = $2 and status in ('pending','approved')) as project_open,
		        count(*) filter (where status = 'pending') as waiting
		 from sound_submission where user_id = $1`,
		[userId, projectId]
	);
	if (waiting[0]?.project_open) return 'This sound is already waiting or in the library.';
	if (Number(waiting[0]?.waiting ?? 0) >= MAX_WAITING)
		return `You already have ${MAX_WAITING} sounds waiting for a reviewer. Wait for a decision first.`;

	await pool.query(
		`insert into sound_submission (user_id, project_id, title, effect, seconds, licence, credit)
		 values ($1, $2, $3, $4, $5, $6, $7)`,
		[
			userId,
			projectId,
			project.title.slice(0, 40) || 'My sound',
			JSON.stringify(effect),
			effectSeconds(effect),
			licence,
			credit
		]
	);
	return undefined;
}

// A waiting sound is withdrawn (and is gone). An approved one stays in the library but is no
// longer the member's. One that was sent back or turned down is simply withdrawn.
export async function withdrawSound(userId: string, id: string): Promise<boolean> {
	const pool = getPool();
	// The library's copy stops being theirs first, so its credit becomes "a ninja"
	await pool.query(
		`update library_sound set added_by = null
		 where submission_id = $1 and added_by = $2`,
		[id, userId]
	);
	const { rowCount } = await pool.query(
		`update sound_submission set
		   status = case when status = 'approved' then 'approved' else 'withdrawn' end,
		   user_id = case when status = 'approved' then null else user_id end
		 where id = $1 and user_id = $2 and status in ('pending','approved','changes','rejected')`,
		[id, userId]
	);
	return (rowCount ?? 0) > 0;
}

// ---- review ----

export type QueueItem = WaitingSound & {
	mine: boolean;
	maker: string;
	createdAt: string;
};

// The sounds waiting for a reviewer, oldest first. The page only ever shows a nickname, as
// everywhere else.
export async function listQueue(reviewerId: string): Promise<QueueItem[]> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM}
		 where s.status = 'pending' and s.user_id is not null
		 order by s.created_at limit 100`
	);
	return rows.map((row) => ({
		id: row.id,
		title: row.title,
		seconds: row.seconds,
		licence: row.licence,
		credit: row.credit === 'none' ? '' : (row.nickname ?? 'a ninja'),
		effect: cleanSoundProject({ effect: row.effect }).effect,
		mine: row.user_id === reviewerId,
		maker: row.nickname ?? 'a ninja',
		createdAt: row.created_at.toISOString()
	}));
}

// A reviewer's decision. A note is needed unless the sound is approved. Approving also needs the
// words for the library (group, tags and what it sounds like), and makes the sound's file. Nobody
// reviews their own sound. Returns a message if it cannot be done.
export async function decideSound(
	reviewerId: string,
	id: string,
	outcome: 'approved' | 'changes' | 'rejected',
	note: string,
	words: Words
): Promise<string | undefined> {
	const clean = note.trim().slice(0, NOTE_MAX);
	if (outcome !== 'approved' && clean.length < 3)
		return 'Write a short note so the member knows why.';
	const pool = getPool();
	const { rows } = await pool.query<Row>(
		`select ${COLUMNS} from ${FROM} where s.id = $1 and s.status = 'pending'`,
		[id]
	);
	const row = rows[0];
	if (!row) return 'That sound is not waiting any more.';
	if (row.user_id === reviewerId) return 'You cannot review your own sound. Ask another reviewer.';

	if (outcome === 'approved') {
		if (!soundsReady()) return 'Sounds are not set up yet (the R2 settings are missing).';
		const checked = await checkWords(words);
		if ('error' in checked) return checked.error;
		// The sound is made again from its recipe, as a WAV file, and added to the library
		const effect = cleanSoundProject({ effect: row.effect }).effect;
		const wav = new Uint8Array(toWav(buildSamples(effect)));
		const result = await storeSound(wav, {
			...checked,
			title: checked.title,
			licence: row.licence,
			credit: '',
			creditChoice: cleanCredit(row.credit),
			addedBy: row.user_id,
			submissionId: row.id
		});
		if ('error' in result) return result.error;
	}
	await pool.query(
		`update sound_submission set status = $2, decided_by = $3, decided_at = now(),
		   decision_note = $4
		 where id = $1 and status = 'pending'`,
		[id, outcome, reviewerId, outcome === 'approved' ? '' : clean]
	);
	return undefined;
}
