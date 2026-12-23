// Members' pixel art avatars. Server code only, because it talks to the database.
//
// The rules (written once, here, so every page follows them):
// - An avatar is a picture the member drew in the pixel art tool and saved as an avatar. Nobody
//   uploads files.
// - It belongs to one member, who can rename it, delete it, and choose one as their avatar.
//   A saved avatar's picture never changes (to change it, save a new one), so it can be cached.
// - Only signed-in members can see a picture, and only the owner, the Champion and Safeguarding
//   Officer, or anyone if it is somebody's current avatar. Other drafts stay private.
// - Champions and Safeguarding Officers can see every avatar and delete any (see `staff` later).
import { cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
import { MAX_AVATARS, parseAvatarData } from '#lib/avatars.ts';
import { dataTooBig, checkProjectTitle } from '#lib/projects.ts';
import { awardAuto } from '#lib/server/achievements.ts';
import { getPool } from '#lib/server/db.ts';
import { encodeGif } from '#lib/server/gif.ts';
import { encodePng } from '#lib/server/png.ts';
import { createProject } from '#lib/server/projects.ts';
import { error } from '@sveltejs/kit';
import type { RoleId } from '#lib/roles.ts';
import { getRoles } from '#lib/server/roles.ts';
import type { PixelData } from '#lib/pixel.ts';

export type AvatarSummary = {
	id: string;
	title: string;
	size: number;
	frames: number;
	createdAt: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isAvatarId = (value: string): boolean => UUID.test(value);

// The member's saved avatars, newest first
export async function listOwnAvatars(userId: string): Promise<AvatarSummary[]> {
	const { rows } = await getPool().query<{
		id: string;
		title: string;
		created_at: Date;
		size: number;
		frames: number;
	}>(
		`select id, title, created_at, (data->>'w')::int as size, jsonb_array_length(data->'frames') as frames
		   from avatar where user_id = $1 order by created_at desc`,
		[userId]
	);
	return rows.map((row) => ({
		id: row.id,
		title: row.title,
		size: row.size,
		frames: row.frames,
		createdAt: row.created_at.toISOString()
	}));
}

// Saves a picture as a new avatar. `data` must already have passed parseAvatarData. Returns its id,
// 'limit' if the member has the most they may keep, or 'too-big'. The limit is checked in the same
// statement that adds the avatar, so two quick clicks can't get past it.
export async function createAvatar(
	userId: string,
	title: string,
	data: PixelData
): Promise<{ id: string } | 'limit' | 'too-big'> {
	if (dataTooBig(data)) return 'too-big';
	const { rows } = await getPool().query<{ id: string }>(
		`insert into avatar (user_id, title, data)
		 select $1::text, $2::text, $4::jsonb
		  where (select count(*) from avatar where user_id = $1) < $3
		 returning id`,
		[userId, title.trim(), MAX_AVATARS, JSON.stringify(data)]
	);
	if (rows[0]) await awardAuto(userId, 'avatar-saved');
	return rows[0] ?? 'limit';
}

export function checkAvatarTitle(title: string): string | null {
	return checkProjectTitle(title)?.replace('project', 'avatar') ?? null;
}

export async function renameAvatar(userId: string, id: string, title: string): Promise<boolean> {
	if (!isAvatarId(id)) return false;
	const { rowCount } = await getPool().query(
		'update avatar set title = $3 where id = $2 and user_id = $1',
		[userId, id, title.trim()]
	);
	return rowCount === 1;
}

// Deletes an avatar. If it was the member's current avatar, they go back to the classic one.
export async function deleteAvatar(userId: string, id: string): Promise<void> {
	if (!isAvatarId(id)) return;
	const pool = getPool();
	await pool.query(
		`update profile set avatar = avatar - 'pixelId' - 'animated', updated_at = now()
		  where user_id = $1 and avatar->>'pixelId' = $2`,
		[userId, id.toLowerCase()]
	);
	await pool.query('delete from avatar where id = $2 and user_id = $1', [userId, id]);
}

// Makes a saved avatar the member's current one. The classic parts stay as the fall back.
export async function useAvatar(
	userId: string,
	id: string,
	current: AvatarConfig
): Promise<boolean> {
	if (!isAvatarId(id)) return false;
	const { rows } = await getPool().query<{ frames: number }>(
		`select jsonb_array_length(data->'frames') as frames from avatar where id = $2 and user_id = $1`,
		[userId, id]
	);
	if (rows.length !== 1) return false;
	// `animated` tells every page whether there is a GIF to show instead of the still picture
	await getPool().query(
		'update profile set avatar = $2::jsonb, updated_at = now() where user_id = $1',
		[userId, JSON.stringify(cleanAvatar({ ...current, pixelId: id, animated: rows[0].frames > 1 }))]
	);
	return true;
}

// Opens a saved avatar as a new pixel art project, to change it. The avatar itself stays as it was.
export async function avatarToProject(
	userId: string,
	id: string
): Promise<{ id: string; slug: string } | 'limit' | 'not-found'> {
	if (!isAvatarId(id)) return 'not-found';
	const { rows } = await getPool().query<{ title: string; data: unknown }>(
		'select title, data from avatar where id = $2 and user_id = $1',
		[userId, id]
	);
	const picture = parseAvatarData(rows[0]?.data);
	if (!rows[0] || !picture) return 'not-found';
	return createProject(userId, 'pixel', rows[0].title, picture);
}

// The saved picture of an avatar, if this viewer may see it (the owner, staff, or anyone signed in
// when somebody is using it now)
async function visiblePicture(viewerId: string, id: string): Promise<PixelData | undefined> {
	if (!isAvatarId(id)) return undefined;
	const { rows } = await getPool().query<{ user_id: string; data: unknown }>(
		'select user_id, data from avatar where id = $1',
		[id]
	);
	const row = rows[0];
	const picture = row && parseAvatarData(row.data);
	if (!row || !picture) return undefined;
	if (row.user_id !== viewerId && !(await isStaff(viewerId))) {
		// Anyone signed in may see an avatar that somebody is using now
		const current = await getPool().query(
			`select 1 from profile where avatar->>'pixelId' = $1 limit 1`,
			[id.toLowerCase()]
		);
		if (current.rowCount !== 1) return undefined;
	}
	return picture;
}

const toRgb = (colour: string): [number, number, number] => [
	parseInt(colour.slice(1, 3), 16),
	parseInt(colour.slice(3, 5), 16),
	parseInt(colour.slice(5, 7), 16)
];

// The picture of an avatar, as a PNG, if this viewer may see it. The picture is its first frame, at
// its own size (the page makes it bigger with sharp pixels). For an animated avatar this is the
// still picture, shown when motion is off.
export async function avatarPng(viewerId: string, id: string): Promise<Buffer | undefined> {
	const picture = await visiblePicture(viewerId, id);
	if (!picture) return undefined;
	const bytes = Buffer.from(picture.frames[0].pixels, 'base64');
	const rgba = new Uint8Array(picture.w * picture.h * 4);
	const colours = picture.palette.map(toRgb);
	bytes.forEach((value, index) => {
		if (value === 0) return;
		rgba.set([...colours[value - 1], 255], index * 4);
	});
	return encodePng(picture.w, picture.h, rgba);
}

// The moving picture of an animated avatar, as a GIF, under the same rules. An avatar with only
// one frame has no GIF.
export async function avatarGif(viewerId: string, id: string): Promise<Buffer | undefined> {
	const picture = await visiblePicture(viewerId, id);
	if (!picture || picture.frames.length < 2) return undefined;
	return encodeGif(
		picture.w,
		picture.h,
		picture.palette.map(toRgb),
		picture.frames.map((frame) => ({
			pixels: new Uint8Array(Buffer.from(frame.pixels, 'base64')),
			ms: frame.ms
		}))
	);
}

// Is this member a Champion or Safeguarding Officer?
export async function isStaff(userId: string): Promise<boolean> {
	return rolesAreStaff(await getRoles(userId));
}

export const rolesAreStaff = (roles: RoleId[]): boolean =>
	roles.includes('champion') || roles.includes('safeguarding-officer');

// Stops the request with "not found" unless the member is staff. The staff pages and actions all call
// this, because an action runs on its own, not only after the layout.
export async function requireStaff(user: { id: string } | undefined): Promise<{ id: string }> {
	if (!user || !(await isStaff(user.id))) error(404, 'Not found');
	return user;
}

export type StaffAvatar = AvatarSummary & { nickname: string; inUse: boolean };

// Every saved avatar, newest first, with its owner's nickname (never a real name or email)
export async function listAllAvatars(): Promise<StaffAvatar[]> {
	const { rows } = await getPool().query<{
		id: string;
		title: string;
		created_at: Date;
		size: number;
		frames: number;
		nickname: string;
		in_use: boolean;
	}>(
		`select a.id, a.title, a.created_at, (a.data->>'w')::int as size,
		        jsonb_array_length(a.data->'frames') as frames, p.nickname,
		        (p.avatar->>'pixelId' = a.id::text) as in_use
		   from avatar a join profile p on p.user_id = a.user_id
		  order by a.created_at desc limit 500`
	);
	return rows.map((row) => ({
		id: row.id,
		title: row.title,
		size: row.size,
		frames: row.frames,
		createdAt: row.created_at.toISOString(),
		nickname: row.nickname,
		inUse: row.in_use
	}));
}

// Deletes any member's avatar (staff only: the caller checks). If it was in use, that member goes
// back to their classic avatar.
export async function staffDeleteAvatar(id: string): Promise<void> {
	if (!isAvatarId(id)) return;
	const pool = getPool();
	await pool.query(
		`update profile set avatar = avatar - 'pixelId' - 'animated', updated_at = now()
		  where avatar->>'pixelId' = $1`,
		[id.toLowerCase()]
	);
	await pool.query('delete from avatar where id = $1', [id]);
}
