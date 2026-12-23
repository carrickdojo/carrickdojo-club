// Members' saved projects, and who may see them. Server code only, because it talks to the database.
//
// The rules (written once, here, so every page follows them):
// - A project belongs to one member. Only the owner can change or delete it.
// - It is private until the owner shares it: with chosen members, or with all members.
// - Someone it is shared with can open it, but not change it. They can make their own copy (a
//   "clone") only if the owner allows copies.
// - Champions and Safeguarding Officers can open any project, read-only. Cloning still follows the
//   owner's setting.
// - Nothing is ever public: only people with an account can see a project.
import { cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
import { cleanProjectCredit, type ProjectCredit } from '#lib/credit.ts';
import {
	checkProjectTitle,
	isLicense,
	MAX_PROJECTS,
	TITLE_MAX,
	type LicenseId,
	type ProjectKind
} from '#lib/projects.ts';
import { isProjectSlug, makeProjectName } from '#lib/project-names.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { getPool } from '#lib/server/db.ts';
import { getRoles } from '#lib/server/roles.ts';
import { thumbnailFor, type Thumbnail } from '#lib/thumbnail.ts';

// What the lists show about one project
export type ProjectSummary = {
	id: string;
	// The friendly name used in the project's address, such as calm-red-fox-river
	slug: string;
	title: string;
	kind: string;
	sharedAll: boolean;
	sharedCount: number;
	updatedAt: string;
	license: string;
	// A small picture of the project's content
	thumbnail?: Thumbnail;
	// Only for projects that belong to someone else: who made it
	owner?: { nickname: string; avatar: AvatarConfig };
};

// One project opened on its own page
export type ProjectDetail = {
	id: string;
	slug: string;
	title: string;
	kind: string;
	sharedAll: boolean;
	allowClone: boolean;
	// The licence the owner chose (an ID from `LICENSES`). A copy keeps the original's licence.
	license: string;
	licenseLocked: boolean;
	// How the owner wants to be credited for this project: their own default, or a choice for it
	credit: ProjectCredit;
	updatedAt: string;
	// How the person asking is allowed to see it
	access: 'owner' | 'shared' | 'staff';
	owner: { nickname: string; avatar: AvatarConfig };
	// "Based on a project by ..." if this is a clone. The nickname is the original owner's latest one.
	basedOn: string | null;
	// Members it is shared with one by one (the owner sees this list)
	sharedWith: { id: string; nickname: string }[];
	// The project's content (what the tool for its kind saved). Check its shape before using it.
	data: unknown;
};

// A project's ID is a UUID. Checking the shape first means a made-up address gives "not found"
// instead of a database error.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isProjectId = (value: string): boolean => UUID.test(value);

type SummaryRow = {
	id: string;
	slug: string;
	title: string;
	kind: string;
	shared_all: boolean;
	shared_count: string;
	updated_at: Date;
	nickname?: string;
	avatar?: unknown;
	data?: unknown;
	license?: string;
};

function toSummary(row: SummaryRow, withOwner: boolean): ProjectSummary {
	return {
		id: row.id,
		slug: row.slug,
		title: row.title,
		kind: row.kind,
		sharedAll: row.shared_all,
		sharedCount: Number(row.shared_count),
		updatedAt: row.updated_at.toISOString(),
		license: row.license ?? 'unset',
		thumbnail: thumbnailFor(row.kind, row.data),
		owner: withOwner
			? { nickname: row.nickname ?? 'A member', avatar: cleanAvatar(row.avatar) }
			: undefined
	};
}

// The member's own projects, newest changes first
export async function listOwn(userId: string): Promise<ProjectSummary[]> {
	const { rows } = await getPool().query<SummaryRow>(
		`select p.id, p.slug, p.title, p.kind, p.shared_all, p.updated_at, p.data, p.license,
		        (select count(*) from project_share s where s.project_id = p.id) as shared_count
		   from project p
		  where p.user_id = $1
		  order by p.updated_at desc`,
		[userId]
	);
	return rows.map((row) => toSummary(row, false));
}

// Projects other members have shared with this member (one by one, or with everyone)
export async function listSharedWithMe(userId: string): Promise<ProjectSummary[]> {
	const { rows } = await getPool().query<SummaryRow>(
		`select p.id, p.slug, p.title, p.kind, p.shared_all, p.updated_at, p.data, 0 as shared_count,
		        o.nickname, o.avatar
		   from project p
		   join profile o on o.user_id = p.user_id
		  where p.user_id <> $1
		    and (p.shared_all or exists (
		          select 1 from project_share s where s.project_id = p.id and s.member_id = $1))
		  order by p.updated_at desc
		  limit 60`,
		[userId]
	);
	return rows.map((row) => toSummary(row, true));
}

type DetailRow = {
	id: string;
	slug: string;
	user_id: string;
	title: string;
	kind: string;
	shared_all: boolean;
	allow_clone: boolean;
	license: string;
	credit: string;
	updated_at: Date;
	nickname: string | null;
	avatar: unknown;
	cloned_from_nickname: string | null;
	original_nickname: string | null;
	shared_with_me: boolean;
	data: unknown;
};

// A project's UUID, from either way of naming it: its UUID (an old address) or its friendly name.
// This only finds the ID. Whether the member may see the project is decided by `getProject` and the
// other functions below. Returns undefined for anything else.
export async function projectIdOf(ref: string): Promise<string | undefined> {
	if (isProjectId(ref)) return ref;
	if (!isProjectSlug(ref)) return undefined;
	const { rows } = await getPool().query<{ id: string }>('select id from project where slug = $1', [
		ref
	]);
	return rows[0]?.id;
}

// Opens one project for this member, or returns undefined if there is no such project or the
// member may not see it. (The two look the same on purpose, so nobody can find out which projects exist.)
// `ref` is the project's friendly name or its UUID.
export async function getProject(userId: string, ref: string): Promise<ProjectDetail | undefined> {
	const byId = isProjectId(ref);
	if (!byId && !isProjectSlug(ref)) return undefined;
	const pool = getPool();
	const { rows } = await pool.query<DetailRow>(
		`select p.id, p.slug, p.user_id, p.title, p.kind, p.shared_all, p.allow_clone, p.license, p.credit, p.updated_at, p.data,
		        o.nickname, o.avatar, p.cloned_from_nickname,
		        orig.nickname as original_nickname,
		        exists (select 1 from project_share s
		                 where s.project_id = p.id and s.member_id = $1) as shared_with_me
		   from project p
		   left join profile o on o.user_id = p.user_id
		   left join project origin on origin.id = p.cloned_from
		   left join profile orig on orig.user_id = origin.user_id
		  where ${byId ? 'p.id' : 'p.slug'} = $2`,
		[userId, ref]
	);
	const row = rows[0];
	if (!row) return undefined;

	let access: ProjectDetail['access'] | undefined;
	if (row.user_id === userId) access = 'owner';
	else if (row.shared_all || row.shared_with_me) access = 'shared';
	else if (await isStaff(userId)) access = 'staff';
	if (!access) return undefined;

	let sharedWith: ProjectDetail['sharedWith'] = [];
	if (access === 'owner') {
		const shared = await pool.query<{ member_id: string; nickname: string }>(
			`select s.member_id, p.nickname
			   from project_share s join profile p on p.user_id = s.member_id
			  where s.project_id = $1 order by lower(p.nickname)`,
			[row.id]
		);
		sharedWith = shared.rows.map((entry) => ({ id: entry.member_id, nickname: entry.nickname }));
	}

	return {
		id: row.id,
		slug: row.slug,
		title: row.title,
		kind: row.kind,
		sharedAll: row.shared_all,
		allowClone: row.allow_clone,
		license: row.license,
		// A copy keeps the licence of the original: it "follows the work"
		licenseLocked: (row.original_nickname ?? row.cloned_from_nickname) !== null,
		credit: cleanProjectCredit(row.credit),
		updatedAt: row.updated_at.toISOString(),
		access,
		owner: { nickname: row.nickname ?? 'A member', avatar: cleanAvatar(row.avatar) },
		// The original's owner's current nickname while they are still here, otherwise the last one we saw
		basedOn: row.original_nickname ?? row.cloned_from_nickname,
		sharedWith,
		data: row.data
	};
}

// Champions and Safeguarding Officers may open any project (read-only)
async function isStaff(userId: string): Promise<boolean> {
	const roles = await getRoles(userId);
	return roles.includes('champion') || roles.includes('safeguarding-officer');
}

// Runs an insert with a fresh friendly name. Two projects can get the same name by chance; the
// database's unique index refuses the second (Postgres code 23505), so we try again with a new name.
async function insertWithName<T>(insert: (slug: string) => Promise<T>): Promise<T> {
	for (let attempt = 0; attempt < 10; attempt++) {
		try {
			return await insert(makeProjectName());
		} catch (error) {
			const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
			if (code !== '23505') throw error;
		}
	}
	throw new Error('Could not find a free project name');
}

// Makes a new, empty project, private to its owner. Returns its id and friendly name (as
// `{ id, slug }`), or 'limit' if the member already has the most they are allowed. The limit is
// checked in the same statement that adds the project, so two quick clicks can't get past it.
export async function createProject(
	userId: string,
	kind: ProjectKind,
	title: string,
	data: object = {}
): Promise<{ id: string; slug: string } | 'limit'> {
	const made = await insertWithName(async (slug) => {
		const { rows } = await getPool().query<{ id: string; slug: string }>(
			`insert into project (user_id, kind, title, data, slug)
			 select $1::text, $2::text, $3::text, $5::jsonb, $6::text
			  where (select count(*) from project where user_id = $1) < $4
			 returning id, slug`,
			[userId, kind, title.trim(), MAX_PROJECTS, JSON.stringify(data), slug]
		);
		return rows[0];
	});
	return made ?? 'limit';
}

// Saves a project's content (the owner only). The caller has already checked its shape for the
// project's kind. The database refuses content over 256 KB, which we report as 'too-big'.
export async function saveData(
	userId: string,
	id: string,
	data: object
): Promise<'saved' | 'too-big' | 'not-found'> {
	if (!isProjectId(id)) return 'not-found';
	try {
		const { rowCount } = await getPool().query(
			'update project set data = $3::jsonb, updated_at = now() where id = $2 and user_id = $1',
			[userId, id, JSON.stringify(data)]
		);
		return rowCount === 1 ? 'saved' : 'not-found';
	} catch (error) {
		// 23514 is Postgres's code for "a check rule was broken", here the size rule
		const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
		if (code === '23514') return 'too-big';
		throw error;
	}
}

// The owner's settings: title, shared with everyone, allow copies, licence, credit. Returns false if it isn't theirs.
export async function saveSettings(
	userId: string,
	id: string,
	settings: {
		title: string;
		sharedAll: boolean;
		allowClone: boolean;
		license: LicenseId;
		credit: ProjectCredit;
	}
): Promise<boolean> {
	if (!isProjectId(id) || checkProjectTitle(settings.title)) return false;
	const { rowCount } = await getPool().query(
		// A copy keeps the original's licence, so for a copy the licence is left as it is
		`update project set title = $3, shared_all = $4, allow_clone = $5, updated_at = now(),
		        license = case when cloned_from is null and cloned_from_nickname is null
		                       then $6 else license end,
		        credit = $7
		  where id = $2 and user_id = $1`,
		[
			userId,
			id,
			settings.title.trim().slice(0, TITLE_MAX),
			settings.sharedAll,
			settings.allowClone,
			isLicense(settings.license) ? settings.license : 'unset',
			cleanProjectCredit(settings.credit)
		]
	);
	return rowCount === 1;
}

// Shares with one more member. Only the owner can, never with themselves, and only with a member
// who has a profile. Sharing twice does nothing the second time.
export async function shareWith(userId: string, id: string, memberId: string): Promise<boolean> {
	if (!isProjectId(id) || memberId === userId) return false;
	const { rowCount } = await getPool().query(
		`insert into project_share (project_id, member_id)
		 select p.id, m.user_id
		   from project p, profile m
		  where p.id = $2 and p.user_id = $1 and m.user_id = $3
		 on conflict do nothing`,
		[userId, id, memberId]
	);
	if (rowCount === 1) await awardAuto(userId, 'project-shared');
	return rowCount === 1;
}

// Stops sharing with one member (the owner only)
export async function unshareWith(userId: string, id: string, memberId: string): Promise<void> {
	if (!isProjectId(id)) return;
	await getPool().query(
		`delete from project_share
		  where project_id = $2 and member_id = $3
		    and exists (select 1 from project where id = $2 and user_id = $1)`,
		[userId, id, memberId]
	);
}

// Deletes a project and its shares (the owner only). Clones other members made stay, because they
// are those members' own copies.
export async function deleteProject(userId: string, id: string): Promise<void> {
	if (!isProjectId(id)) return;
	await getPool().query('delete from project where id = $2 and user_id = $1', [userId, id]);
}

// Makes a private copy for this member, if they may see the project and the owner allows copies.
// Staff can see every project but cloning still follows the owner's setting. Returns the new id and
// friendly name (as `{ id, slug }`), 'limit' if the member has the most projects allowed, or
// undefined if it can't be copied. `ref` is the project's friendly name or UUID.
export async function cloneProject(
	userId: string,
	ref: string
): Promise<{ id: string; slug: string } | 'limit' | undefined> {
	const project = await getProject(userId, ref);
	if (!project || !project.allowClone || project.access === 'staff') return undefined;
	const copy = await insertWithName(async (slug) => {
		const { rows } = await getPool().query<{ id: string; slug: string }>(
			`insert into project (user_id, kind, title, data, license, cloned_from, cloned_from_nickname, slug)
			 select $1::text, p.kind, left(p.title || ' (copy)', $4), p.data, p.license, p.id, o.nickname, $5::text
			   from project p left join profile o on o.user_id = p.user_id
			  where p.id = $2
			    and (select count(*) from project where user_id = $1) < $3
			 returning id, slug`,
			[userId, project.id, MAX_PROJECTS, TITLE_MAX, slug]
		);
		return rows[0];
	});
	return copy ?? 'limit';
}
