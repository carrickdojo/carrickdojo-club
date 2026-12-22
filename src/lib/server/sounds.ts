// The sound library: sounds, their groups (categories) and tags. Server code only, because it talks to
// the database and to Cloudflare R2. It is modelled on the picture library (library.ts), so the two
// work the same way. The sounds built into the site (src/content/library-sounds.json) are copied into
// the database by `pnpm run db:migrate`, so everything is searched in one place.
//
// The rules (written once, here):
// - Only Sound curators add, edit or remove sounds directly, and any curator may change any sound
//   (the pages and actions check the role). Members' sounds come in through a review instead (see
//   sound-submissions.ts), and join the library here when a reviewer approves them.
// - A sound is a WAV file of at most LIBRARY_MAX_SECONDS seconds and MAX_UPLOAD_BYTES bytes.
// - The file names are made of the title and a random ending, so a new sound never replaces another.
// - The whole library may hold 200 MB.
// - Any signed-in member can report a sound (not their own). A curator then looks at it.
// - Built-in sounds are read-only here: they change in the code.
import { randomBytes } from 'node:crypto';
import { cleanCredit } from '#lib/credit.ts';
import { cleanTags } from '#lib/image-rules.js';
import {
	LIBRARY_MAX_SECONDS,
	MAX_LIBRARY_BYTES,
	MAX_UPLOAD_BYTES,
	type LibrarySound
} from '#lib/sound-library.ts';
import { readWav } from '#lib/sound-wav.ts';
import { getPool } from '#lib/server/db.ts';
import { deleteObject, putObject, storeReady } from '#lib/server/r2.ts';

// Can the site store sounds? False until the R2 settings (including the sounds bucket) are set.
export const soundsReady = (): boolean => storeReady('sounds');

// How many sounds the gallery shows on a page
export const GALLERY_PAGE_SIZE = 24;

// A sound as the staff page needs it: also who added it, how big it is and whether it was reported
// (a nickname, never a real name)
export type StaffSound = LibrarySound & {
	builtin: boolean;
	bytes: number;
	reported: boolean;
	// True for a member's sound: its credit is their choice, so a curator cannot type it
	memberCredit: boolean;
	addedBy: string | null;
	addedByName: string | null;
	createdAt: string;
};

export type SoundGroup = { id: string; label: string; count: number };

type Row = {
	id: string;
	title: string;
	description: string;
	file: string;
	category: string;
	seconds: number;
	licence: string;
	credit: string;
	credit_choice: string | null;
	tags: string[];
	peaks: number[];
	builtin: boolean;
	bytes: number;
	reported: boolean;
	added_by: string | null;
	nickname: string | null;
	created_at: Date;
};

const COLUMNS = `s.id, s.title, s.description, s.file, s.category, s.seconds, s.licence, s.credit,
	s.credit_choice, s.tags, s.peaks, s.builtin, s.bytes, s.reported, s.added_by, p.nickname, s.created_at`;
const FROM = 'library_sound s left join profile p on p.user_id = s.added_by';

// Words to show for the maker. A curator's sound has its credit in words. A member's sound has only
// their choice, and the nickname is read now, so a member who changes their nickname or leaves is
// handled correctly: a nickname, or "a ninja". "No credit" shows nothing.
function creditOf(row: Row): string {
	if (row.credit_choice === null) return row.credit;
	const choice = cleanCredit(row.credit_choice);
	if (choice === 'none') return '';
	if (choice === 'nickname' && row.nickname && row.added_by) return row.nickname;
	return 'a ninja';
}

// Only what a picker or gallery needs. Nothing about who added a sound goes to ordinary members.
function toPublic(row: Row): LibrarySound {
	return {
		id: row.id,
		title: row.title,
		description: row.description,
		file: row.file,
		category: row.category,
		seconds: row.seconds,
		licence: row.licence,
		credit: creditOf(row),
		tags: row.tags,
		peaks: row.peaks
	};
}

function toStaff(row: Row): StaffSound {
	return {
		...toPublic(row),
		builtin: row.builtin,
		bytes: row.bytes,
		reported: row.reported,
		memberCredit: row.credit_choice !== null,
		addedBy: row.added_by,
		addedByName: row.nickname,
		createdAt: row.created_at.toISOString()
	};
}

// ---- reading ----

// Every sound, for the picker in the web page tool (it searches them in the browser). If the
// database cannot be read, no sounds show.
export async function listForPicker(): Promise<LibrarySound[]> {
	try {
		const { rows } = await getPool().query<Row>(
			`select ${COLUMNS} from ${FROM} order by lower(s.title) limit 500`
		);
		return rows.map(toPublic);
	} catch {
		return [];
	}
}

// The groups, with how many sounds each holds
export async function listGroups(): Promise<SoundGroup[]> {
	const { rows } = await getPool().query<{ id: string; label: string; count: string }>(
		`select c.id, c.label, count(s.id) as count from sound_category c
		 left join library_sound s on s.category = c.id
		 group by c.id order by c.position, lower(c.label)`
	);
	return rows.map((row) => ({ id: row.id, label: row.label, count: Number(row.count) }));
}

export type Search = { q: string; category: string; tag: string; page: number };

// One page of the gallery: the sounds that match, newest first, and how many there are in all
export async function searchSounds(
	search: Search
): Promise<{ items: LibrarySound[]; total: number; pages: number; page: number }> {
	const where: string[] = [];
	const values: unknown[] = [];
	// Each word must be in the title, the description or one of the tags. `%` and `_` are escaped, so
	// they are searched for as they are.
	const words = search.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
	for (const word of words) {
		values.push(`%${word.replace(/[\\%_]/g, '\\$&')}%`);
		const n = values.length;
		where.push(
			`(s.title ilike $${n} or s.description ilike $${n} or exists (select 1 from unnest(s.tags) t where t like $${n}))`
		);
	}
	if (search.category) {
		values.push(search.category);
		where.push(`s.category = $${values.length}`);
	}
	if (search.tag) {
		values.push(search.tag);
		where.push(`$${values.length} = any(s.tags)`);
	}
	const clause = where.length > 0 ? `where ${where.join(' and ')}` : '';
	const count = await getPool().query<{ total: string }>(
		`select count(*) as total from library_sound s ${clause}`,
		values
	);
	const total = Number(count.rows[0]?.total ?? 0);
	const pages = Math.max(1, Math.ceil(total / GALLERY_PAGE_SIZE));
	const page = Math.min(Math.max(1, Math.floor(search.page) || 1), pages);
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM} ${clause}
		 order by s.created_at desc, s.id limit ${GALLERY_PAGE_SIZE} offset ${(page - 1) * GALLERY_PAGE_SIZE}`,
		values
	);
	return { items: rows.map(toPublic), total, pages, page };
}

// The tags used most, for the tag cloud in the gallery
export async function popularTags(limit = 30): Promise<{ tag: string; count: number }[]> {
	const { rows } = await getPool().query<{ tag: string; count: string }>(
		`select t as tag, count(*) as count from library_sound, unnest(tags) t
		 group by t order by count(*) desc, t limit $1`,
		[limit]
	);
	return rows.map((row) => ({ tag: row.tag, count: Number(row.count) }));
}

// The sounds staff look after (not the built-in ones): reported ones first, then newest first
export async function listManaged(): Promise<StaffSound[]> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM} where not s.builtin
		 order by s.reported desc, s.created_at desc limit 500`
	);
	return rows.map(toStaff);
}

export async function getSound(id: string): Promise<StaffSound | undefined> {
	if (!/^[0-9a-f-]{36}$/.test(id)) return undefined;
	const { rows } = await getPool().query<Row>(`select ${COLUMNS} from ${FROM} where s.id = $1`, [
		id
	]);
	return rows[0] ? toStaff(rows[0]) : undefined;
}

// How many bytes the sounds take up
export async function libraryBytes(): Promise<number> {
	const { rows } = await getPool().query<{ total: string }>(
		'select coalesce(sum(bytes), 0) as total from library_sound'
	);
	return Number(rows[0]?.total ?? 0);
}

// ---- the words about a sound ----

export type Words = { title: string; description: string; category: string; tags: string };
export type Fields = Words & { licence: string; credit: string };

type CleanWords = Omit<Words, 'tags'> & { tags: string[] };

// Checks the words about a sound (what a curator typed, or a reviewer when approving). Returns the
// clean words, or the words to show if something is wrong.
export async function checkWords(words: Words): Promise<CleanWords | { error: string }> {
	const { title, description, category } = words;
	if (title.length < 1 || title.length > 40)
		return { error: 'The title needs 1 to 40 characters.' };
	if (description.length < 1 || description.length > 125 || /["<>]/.test(description))
		return {
			error:
				'"What it sounds like" needs 1 to 125 characters, with no quotes or < >. It is for people who cannot hear the sound.'
		};
	const found = await getPool().query('select 1 from sound_category where id = $1', [category]);
	if (found.rowCount === 0) return { error: 'Pick a group.' };
	const tags = cleanTags(words.tags);
	if (tags.length === 0) return { error: 'Add at least one tag (for example: laser, game).' };
	return { title, description, category, tags };
}

// A lowercase file name stem from the title, such as "Big Boom!" -> "big-boom"
const stem = (title: string): string =>
	title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 30) || 'sound';

// ---- storing a sound ----

type NewSound = CleanWords & {
	licence: string;
	credit: string;
	creditChoice: string | null;
	addedBy: string | null;
	submissionId: string | null;
};

// Checks a WAV file and its size, writes it to R2 and adds the row. Returns the new sound, or the
// words to show if it was refused (nothing is stored then). Used for a curator's upload and for the
// file the site makes when a reviewer approves a member's sound.
export async function storeSound(
	wav: Uint8Array<ArrayBuffer>,
	details: NewSound
): Promise<{ sound: StaffSound } | { error: string }> {
	if (!soundsReady()) return { error: 'Sounds are not set up yet (the R2 settings are missing).' };
	const info = readWav(wav);
	if ('error' in info) return info;
	if (info.seconds > LIBRARY_MAX_SECONDS)
		return {
			error: `That sound lasts ${info.seconds.toFixed(1)} seconds. The library takes ${LIBRARY_MAX_SECONDS} seconds or less.`
		};
	if ((await libraryBytes()) + wav.length > MAX_LIBRARY_BYTES)
		return { error: 'The library is full (200 MB). Remove some sounds first.' };

	const name = `${stem(details.title)}-${randomBytes(3).toString('hex')}.wav`;
	// The file goes to R2 first, so a sound is never listed without its file
	const failed = await putObject(name, wav, 'audio/wav', 'sounds');
	if (failed) return { error: failed };
	try {
		const { rows } = await getPool().query<{ id: string }>(
			`insert into library_sound
			   (title, description, file, category, seconds, licence, credit, credit_choice, bytes, tags, peaks, added_by, submission_id)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id`,
			[
				details.title,
				details.description,
				name,
				details.category,
				info.seconds,
				details.licence,
				details.credit,
				details.creditChoice,
				wav.length,
				details.tags,
				info.peaks,
				details.addedBy,
				details.submissionId
			]
		);
		const found = await getSound(rows[0].id);
		if (!found) throw new Error('Saved but not found');
		return { sound: found };
	} catch (err) {
		// The database failed, so take the file back out rather than leave it behind
		await deleteObject(name, 'sounds').catch(() => undefined);
		throw err;
	}
}

// ---- adding, changing and removing sounds (Sound curators) ----

// Adds a sound a curator uploaded
export async function addSound(
	userId: string,
	file: File,
	fields: Fields
): Promise<{ sound: StaffSound } | { error: string }> {
	if (!soundsReady()) return { error: 'Sounds are not set up yet (the R2 settings are missing).' };
	const clean = await checkWords(fields);
	if ('error' in clean) return clean;
	if (fields.licence.length < 1 || fields.licence.length > 80)
		return { error: 'The licence needs 1 to 80 characters.' };
	if (fields.credit.length < 1 || fields.credit.length > 80)
		return { error: 'The credit needs 1 to 80 characters.' };
	if (!file.name.toLowerCase().endsWith('.wav')) return { error: 'Only .wav files are allowed.' };
	if (file.size < 1) return { error: 'Choose a file.' };
	if (file.size > MAX_UPLOAD_BYTES)
		return { error: 'That file is over 2 MB. Make it shorter first.' };
	return storeSound(new Uint8Array(await file.arrayBuffer()), {
		...clean,
		licence: fields.licence,
		credit: fields.credit,
		creditChoice: null,
		addedBy: userId,
		submissionId: null
	});
}

// Changes the words about a sound (title, what it sounds like, group, licence, credit, tags). The
// sound itself is not changed. Built-in sounds cannot be edited. The page checks that the member is a
// Sound curator. Returns undefined if it worked, or the words to show.
export async function updateSound(id: string, fields: Fields): Promise<string | undefined> {
	const sound = await getSound(id);
	if (!sound || sound.builtin) return 'That sound is not there, or it is built into the site.';
	const clean = await checkWords(fields);
	if ('error' in clean) return clean.error;
	if (fields.licence.length < 1 || fields.licence.length > 80)
		return 'The licence needs 1 to 80 characters.';
	// A member's sound keeps its own credit (their choice), so only a curator's sound has credit words
	const credit = fields.credit;
	if (credit.length > 80) return 'The credit needs at most 80 characters.';
	await getPool().query(
		`update library_sound set title = $2, description = $3, category = $4, licence = $5,
		   credit = case when credit_choice is null then $6 else credit end, tags = $7
		 where id = $1`,
		[id, clean.title, clean.description, clean.category, fields.licence, credit, clean.tags]
	);
	return undefined;
}

// Removes a sound: its file in R2 first, then its row. Pages that use a removed sound will not play
// it. If it came from a member's submission, that submission is marked "not accepted", so it is not
// approved without a sound in the library. Returns false if it is not there or is built in.
export async function removeSound(id: string): Promise<boolean> {
	const sound = await getSound(id);
	if (!sound || sound.builtin) return false;
	await deleteObject(sound.file, 'sounds');
	const pool = getPool();
	const { rows } = await pool.query<{ submission_id: string | null }>(
		'delete from library_sound where id = $1 returning submission_id',
		[id]
	);
	const submission = rows[0]?.submission_id;
	if (submission)
		await pool.query(
			`update sound_submission set status = 'rejected',
			   decision_note = 'A sound curator took this sound out of the library.'
			 where id = $1 and status = 'approved'`,
			[submission]
		);
	return true;
}

// ---- reports ----

// A member reports a sound (not their own). A Sound curator then looks at it on Manage sounds.
export async function reportSound(userId: string, id: string): Promise<boolean> {
	const { rowCount } = await getPool().query(
		`update library_sound set reported = true
		 where id = $1 and not builtin and added_by is distinct from $2`,
		[id, userId]
	);
	return (rowCount ?? 0) > 0;
}

// A curator has looked at a reported sound and it is fine
export async function clearReport(id: string): Promise<void> {
	await getPool().query('update library_sound set reported = false where id = $1', [id]);
}

// ---- groups (categories) ----

// A group's id is made from its first label and never changes, so renaming is safe
const groupId = (label: string): string =>
	label
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 24);

const labelProblem = (label: string): string | undefined =>
	label.length < 2 || label.length > 24 ? 'A group name needs 2 to 24 characters.' : undefined;

export async function addGroup(label: string): Promise<string | undefined> {
	const problem = labelProblem(label);
	if (problem) return problem;
	const id = groupId(label);
	if (!id) return 'Use some letters or digits in the name.';
	const { rowCount } = await getPool().query(
		`insert into sound_category (id, label, position)
		 select $1, $2, coalesce(max(position), 0) + 1 from sound_category
		 on conflict (id) do nothing`,
		[id, label]
	);
	return rowCount === 0 ? 'There is already a group like that.' : undefined;
}

export async function renameGroup(id: string, label: string): Promise<string | undefined> {
	const problem = labelProblem(label);
	if (problem) return problem;
	const { rowCount } = await getPool().query('update sound_category set label = $2 where id = $1', [
		id,
		label
	]);
	return rowCount === 0 ? 'That group is not there.' : undefined;
}

// A group can only be removed when no sound is in it
export async function deleteGroup(id: string): Promise<string | undefined> {
	const used = await getPool().query('select 1 from library_sound where category = $1 limit 1', [
		id
	]);
	if ((used.rowCount ?? 0) > 0) return 'Move or remove its sounds first.';
	await getPool().query('delete from sound_category where id = $1', [id]);
	return undefined;
}
