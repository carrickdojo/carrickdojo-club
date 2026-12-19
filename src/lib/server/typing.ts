// Members' saved typing sessions and totals. Server code only, because it talks to the database.
//
// The rules (written once, here, so every page follows them):
// - Nothing is saved unless the member chooses Save. A session that is not saved never reaches the
//   server at all.
// - A session belongs to one member. Only that member can see, export or delete it. No role (not
//   even a mentor, Champion or Safeguarding Officer) can read another member's typing stats, and no
//   page lists members' stats.
// - Everything is deleted with the member's account (the tables cascade), or sooner by the member.
// - We keep only numbers about keys, never what was typed.
// - To keep the database quiet, a save is one short transaction (one read, two writes), and the
//   stats page reads one small totals row plus a page of recent sessions.
import { ACHIEVEMENTS } from '#lib/achievements.ts';
import { awardAchievement } from '#lib/server/achievements.ts';
import { getPool } from '#lib/server/db.ts';
import {
	addToSummary,
	cleanSession,
	dublinDay,
	emptySummary,
	MAX_SESSIONS,
	parseSummary,
	readDetail,
	sessionResult,
	triggersFor,
	type CleanSession,
	type Summary
} from '#lib/typing.ts';

// What the lists show about one saved session
export type SessionRow = {
	id: string;
	lesson: string;
	track: string;
	level: number;
	ms: number;
	chars: number;
	errors: number;
	wpm: number;
	accuracy: number;
	savedAt: string;
};

// A session ID is a UUID. Checking the shape first means a made-up ID gives "not found" and not a
// database error.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isSessionId = (value: string): boolean => UUID.test(value);

// What comes back from the database for one session row (the numbers `real` and `bigint` come
// back as numbers and text, so `wpm` and `accuracy` are converted)
type Row = {
	id: string;
	lesson: string;
	track: string;
	level: number;
	duration_ms: number;
	chars: number;
	errors: number;
	wpm: number;
	accuracy: number;
	created_at: Date;
};

function toRow(row: Row): SessionRow {
	return {
		id: row.id,
		lesson: row.lesson,
		track: row.track,
		level: row.level,
		ms: row.duration_ms,
		chars: row.chars,
		errors: row.errors,
		wpm: row.wpm,
		accuracy: row.accuracy,
		savedAt: row.created_at.toISOString()
	};
}

// The columns the lists need (not the per-key detail, which is only needed to rebuild the totals)
const COLUMNS = 'id, lesson, track, level, duration_ms, chars, errors, wpm, accuracy, created_at';

// What a save gives back to the page
export type SaveResult =
	| {
			ok: true;
			wpm: number;
			accuracy: number;
			// Achievements this save unlocked, so the page can say so
			unlocked: { id: string; title: string }[];
	  }
	| { ok: false; error: string };

// Saves one session and updates the totals. `raw` is whatever the browser sent, so it is checked
// first. Two saves at the very same moment could miss one in the totals; deleting a session works
// the totals out again from the sessions, so it can never go wrong for long.
export async function saveSession(userId: string, raw: unknown): Promise<SaveResult> {
	const session = cleanSession(raw);
	if (typeof session === 'string') return { ok: false, error: session };

	const result = sessionResult(session);
	const now = new Date();
	const client = await getPool().connect();
	let before: Summary;
	let after: Summary;
	try {
		await client.query('begin');
		// One read: the totals so far
		const { rows } = await client.query<{ data: unknown }>(
			'select data from typing_summary where user_id = $1',
			[userId]
		);
		before = parseSummary(rows[0]?.data);
		if (before.sessions >= MAX_SESSIONS) {
			await client.query('rollback');
			return {
				ok: false,
				error: `You have ${MAX_SESSIONS} saved sessions, which is the most. Download your data and delete some old sessions to save more.`
			};
		}
		after = parseSummary(rows[0]?.data);
		addToSummary(after, session, dublinDay(now));

		// Two writes: the session, then the new totals
		await client.query(
			`insert into typing_session
			   (user_id, lesson, track, level, duration_ms, chars, errors, wpm, accuracy, detail, created_at)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
			[
				userId,
				session.lesson,
				session.track,
				session.level,
				session.ms,
				session.hits,
				session.misses,
				result.wpm,
				result.accuracy,
				JSON.stringify({
					keys: session.keys,
					pairs: session.pairs,
					correct: session.correct,
					...session.extra
				}),
				now
			]
		);
		await client.query(
			`insert into typing_summary (user_id, data, updated_at) values ($1, $2, now())
			 on conflict (user_id) do update set data = $2, updated_at = now()`,
			[userId, JSON.stringify(after)]
		);
		await client.query('commit');
	} catch (err) {
		await client.query('rollback').catch(() => undefined);
		throw err;
	} finally {
		client.release();
	}

	return {
		ok: true,
		wpm: result.wpm,
		accuracy: result.accuracy,
		unlocked: await awardTyping(userId, triggersFor(before, session, after))
	};
}

// Gives the achievements these triggers stand for, and says which were new. Never throws, because
// an award must never break a save.
async function awardTyping(
	userId: string,
	triggers: string[]
): Promise<{ id: string; title: string }[]> {
	const unlocked: { id: string; title: string }[] = [];
	try {
		for (const achievement of ACHIEVEMENTS.filter((item) => triggers.includes(item.auto ?? ''))) {
			if (await awardAchievement(userId, achievement.id, null)) {
				unlocked.push({ id: achievement.id, title: achievement.title });
			}
		}
	} catch {
		// Nothing to do: they will get it next time
	}
	return unlocked;
}

// The member's totals (empty ones if they have saved nothing yet). One read.
export async function getSummary(userId: string): Promise<Summary> {
	const { rows } = await getPool().query<{ data: unknown }>(
		'select data from typing_summary where user_id = $1',
		[userId]
	);
	return rows[0] ? parseSummary(rows[0].data) : emptySummary();
}

// The newest saved sessions, one page at a time. `before` is the `savedAt` of the last session on
// the previous page. The page is one longer than `limit` so the caller knows if there is more.
export async function getSessions(
	userId: string,
	limit: number,
	before?: string
): Promise<{ sessions: SessionRow[]; more: boolean }> {
	const beforeDate = before ? new Date(before) : undefined;
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from typing_session
		 where user_id = $1 and ($2::timestamptz is null or created_at < $2)
		 order by created_at desc limit $3`,
		[userId, beforeDate && !Number.isNaN(beforeDate.getTime()) ? beforeDate : null, limit + 1]
	);
	return { sessions: rows.slice(0, limit).map(toRow), more: rows.length > limit };
}

// Deletes one of the member's own sessions and works the totals out again from what is left.
// Gives back false if there is no such session (or it is not theirs).
export async function deleteSession(userId: string, id: string): Promise<boolean> {
	if (!isSessionId(id)) return false;
	const result = await getPool().query(
		'delete from typing_session where id = $1 and user_id = $2',
		[id, userId]
	);
	if ((result.rowCount ?? 0) === 0) return false;
	await rebuildSummary(userId);
	return true;
}

// Deletes all of the member's typing sessions and totals. Their achievements stay (an achievement
// is something they earned, and is kept with the other achievements).
export async function deleteAllStats(userId: string): Promise<void> {
	await getPool().query('delete from typing_session where user_id = $1', [userId]);
	await getPool().query('delete from typing_summary where user_id = $1', [userId]);
}

// Works the totals out again from every saved session, oldest first (so streaks come out right)
async function rebuildSummary(userId: string): Promise<void> {
	const { rows } = await getPool().query<Row & { detail: unknown }>(
		`select ${COLUMNS}, detail from typing_session where user_id = $1 order by created_at asc`,
		[userId]
	);
	const summary = emptySummary();
	for (const row of rows) {
		const session: CleanSession = {
			lesson: row.lesson,
			track: row.track,
			level: row.level,
			ms: row.duration_ms,
			hits: row.chars,
			misses: row.errors,
			...readDetail(row.detail)
		};
		addToSummary(summary, session, dublinDay(row.created_at));
	}
	if (summary.sessions === 0) {
		await getPool().query('delete from typing_summary where user_id = $1', [userId]);
		return;
	}
	await getPool().query(
		`insert into typing_summary (user_id, data, updated_at) values ($1, $2, now())
		 on conflict (user_id) do update set data = $2, updated_at = now()`,
		[userId, JSON.stringify(summary)]
	);
}

// Everything we hold about the member's typing, for them to download
export type TypingExport = {
	exportedAt: string;
	summary: Summary;
	sessions: (SessionRow & { keys: unknown; pairs: unknown })[];
};

export async function exportAll(userId: string): Promise<TypingExport> {
	const summary = await getSummary(userId);
	const { rows } = await getPool().query<Row & { detail: { keys?: unknown; pairs?: unknown } }>(
		`select ${COLUMNS}, detail from typing_session where user_id = $1 order by created_at asc`,
		[userId]
	);
	return {
		exportedAt: new Date().toISOString(),
		summary,
		sessions: rows.map((row) => ({
			...toRow(row),
			keys: row.detail.keys ?? {},
			pairs: row.detail.pairs ?? {}
		}))
	};
}

// The same sessions as a spreadsheet (CSV): one line each, without the per-key detail. Every cell
// is a number, a date or one of our own lesson names, so there is nothing to escape.
export function sessionsToCsv(sessions: SessionRow[]): string {
	const lines = ['saved_at,lesson,track,level,seconds,characters,errors,wpm,accuracy'];
	for (const s of sessions) {
		lines.push(
			[
				s.savedAt,
				s.lesson,
				s.track,
				s.level,
				Math.round(s.ms / 1000),
				s.chars,
				s.errors,
				s.wpm,
				s.accuracy
			].join(',')
		);
	}
	return `${lines.join('\n')}\n`;
}
