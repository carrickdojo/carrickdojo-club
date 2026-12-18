// The picture library: pictures, their groups (categories) and tags. Server code only, because it
// talks to the database and to Cloudflare R2. The pictures built into the site
// (src/content/images.json) are copied into the database by `pnpm run db:migrate`, so everything is
// searched in one place.
//
// The rules (written once, here):
// - Only Image curators add, edit or remove pictures, and any curator may change any picture (the
//   pages and actions check the role).
// - A picture is made as small as possible when it is added (see image-optimise.ts), and the original
//   is not kept. A bigger picture also gets a thumbnail, which is what lists and galleries show.
// - The file names are made of the title and a random ending, so a new upload never replaces another.
// - The whole library may hold 200 MB (the pictures and their thumbnails).
// - Built-in pictures are read-only here: they change in the code.
import { randomBytes } from 'node:crypto';
import { IMAGES, type LibraryImage } from '#lib/images.ts';
import {
	cleanTags,
	MAX_LIBRARY_BYTES,
	MAX_UPLOAD_BYTES,
	UPLOAD_EXTENSIONS
} from '#lib/image-rules.js';
import { getPool } from '#lib/server/db.ts';
import { optimise } from '#lib/server/image-optimise.ts';
import { deleteObject, putObject, uploadsReady } from '#lib/server/r2.ts';

export { uploadsReady };

// How many pictures the gallery shows on a page
export const GALLERY_PAGE_SIZE = 24;

// A picture as the staff page needs it: also who added it and how big it is (a nickname, never a
// real name)
export type UploadedImage = LibraryImage & {
	builtin: boolean;
	bytes: number;
	addedBy: string | null;
	addedByName: string | null;
	createdAt: string;
};

export type Category = { id: string; label: string; count: number };

type Row = {
	id: string;
	title: string;
	alt: string;
	file: string;
	category: string;
	width: number;
	height: number;
	licence: string;
	credit: string;
	tags: string[];
	thumb: string | null;
	thumb_w: number;
	thumb_h: number;
	builtin: boolean;
	bytes: number;
	added_by: string | null;
	nickname: string | null;
	created_at: Date;
};

const COLUMNS = `i.id, i.title, i.alt, i.file, i.category, i.width, i.height, i.licence, i.credit,
	i.tags, i.thumb, i.thumb_w, i.thumb_h, i.builtin, i.bytes, i.added_by, p.nickname, i.created_at`;
const FROM = 'library_image i left join profile p on p.user_id = i.added_by';

// Only what a picker or gallery needs. Nothing about who added a picture goes to ordinary members.
function toPublic(row: Row): LibraryImage {
	return {
		id: row.id,
		title: row.title,
		alt: row.alt,
		file: row.file,
		category: row.category,
		width: row.width,
		height: row.height,
		licence: row.licence,
		credit: row.credit,
		tags: row.tags,
		...(row.thumb ? { thumb: row.thumb, thumbWidth: row.thumb_w, thumbHeight: row.thumb_h } : {})
	};
}

function toUploaded(row: Row): UploadedImage {
	return {
		...toPublic(row),
		builtin: row.builtin,
		bytes: row.bytes,
		addedBy: row.added_by,
		addedByName: row.nickname,
		createdAt: row.created_at.toISOString()
	};
}

// ---- reading ----

// Every picture, for the picker in the web page tool (it searches them in the browser). If the
// database cannot be read, the built-in pictures still work.
export async function listForPicker(): Promise<LibraryImage[]> {
	try {
		const { rows } = await getPool().query<Row>(
			`select ${COLUMNS} from ${FROM} order by lower(i.title) limit 1000`
		);
		return rows.length > 0 ? rows.map(toPublic) : IMAGES;
	} catch {
		return IMAGES;
	}
}

// The groups, with how many pictures each holds
export async function listCategories(): Promise<Category[]> {
	const { rows } = await getPool().query<{ id: string; label: string; count: string }>(
		`select c.id, c.label, count(i.id) as count from image_category c
		 left join library_image i on i.category = c.id
		 group by c.id order by c.position, lower(c.label)`
	);
	return rows.map((row) => ({ id: row.id, label: row.label, count: Number(row.count) }));
}

export type Search = { q: string; category: string; tag: string; page: number };

// One page of the gallery: the pictures that match, newest first, and how many there are in all
export async function searchImages(
	search: Search
): Promise<{ items: LibraryImage[]; total: number; pages: number; page: number }> {
	const where: string[] = [];
	const values: unknown[] = [];
	// Each word must be in the title, the alt text or one of the tags. `%` and `_` are escaped, so
	// they are searched for as they are.
	const words = search.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
	for (const word of words) {
		values.push(`%${word.replace(/[\\%_]/g, '\\$&')}%`);
		const n = values.length;
		where.push(
			`(i.title ilike $${n} or i.alt ilike $${n} or exists (select 1 from unnest(i.tags) t where t like $${n}))`
		);
	}
	if (search.category) {
		values.push(search.category);
		where.push(`i.category = $${values.length}`);
	}
	if (search.tag) {
		values.push(search.tag);
		where.push(`$${values.length} = any(i.tags)`);
	}
	const clause = where.length > 0 ? `where ${where.join(' and ')}` : '';
	const count = await getPool().query<{ total: string }>(
		`select count(*) as total from library_image i ${clause}`,
		values
	);
	const total = Number(count.rows[0]?.total ?? 0);
	const pages = Math.max(1, Math.ceil(total / GALLERY_PAGE_SIZE));
	const page = Math.min(Math.max(1, Math.floor(search.page) || 1), pages);
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM} ${clause}
		 order by i.created_at desc, i.id limit ${GALLERY_PAGE_SIZE} offset ${(page - 1) * GALLERY_PAGE_SIZE}`,
		values
	);
	return { items: rows.map(toPublic), total, pages, page };
}

// The tags used most, for the tag cloud in the gallery
export async function popularTags(limit = 30): Promise<{ tag: string; count: number }[]> {
	const { rows } = await getPool().query<{ tag: string; count: string }>(
		`select t as tag, count(*) as count from library_image, unnest(tags) t
		 group by t order by count(*) desc, t limit $1`,
		[limit]
	);
	return rows.map((row) => ({ tag: row.tag, count: Number(row.count) }));
}

// The pictures staff added (not the built-in ones), newest first
export async function listUploaded(): Promise<UploadedImage[]> {
	const { rows } = await getPool().query<Row>(
		`select ${COLUMNS} from ${FROM} where not i.builtin order by i.created_at desc limit 500`
	);
	return rows.map(toUploaded);
}

export async function getImage(id: string): Promise<UploadedImage | undefined> {
	if (!/^[0-9a-f-]{36}$/.test(id)) return undefined;
	const { rows } = await getPool().query<Row>(`select ${COLUMNS} from ${FROM} where i.id = $1`, [
		id
	]);
	return rows[0] ? toUploaded(rows[0]) : undefined;
}

// How many bytes the uploaded pictures (and their thumbnails) take up
export async function libraryBytes(): Promise<number> {
	const { rows } = await getPool().query<{ total: string }>(
		'select coalesce(sum(bytes), 0) as total from library_image'
	);
	return Number(rows[0]?.total ?? 0);
}

// ---- the words about a picture ----

export type Fields = {
	title: string;
	alt: string;
	category: string;
	licence: string;
	credit: string;
	tags: string;
};

type CleanFields = Omit<Fields, 'tags'> & { tags: string[] };

// Checks what a mentor typed. Returns the clean fields, or the words to show if something is wrong.
async function checkFields(fields: Fields): Promise<CleanFields | { error: string }> {
	const { title, alt, category, licence, credit } = fields;
	if (title.length < 1 || title.length > 40)
		return { error: 'The title needs 1 to 40 characters.' };
	if (alt.length < 1 || alt.length > 125 || /["<>]/.test(alt))
		return { error: 'The alt text needs 1 to 125 characters, with no quotes or < >.' };
	if (licence.length < 1 || licence.length > 80)
		return { error: 'The licence needs 1 to 80 characters.' };
	if (credit.length < 1 || credit.length > 80)
		return { error: 'The credit needs 1 to 80 characters.' };
	const found = await getPool().query('select 1 from image_category where id = $1', [category]);
	if (found.rowCount === 0) return { error: 'Pick a group.' };
	const tags = cleanTags(fields.tags);
	if (tags.length === 0) return { error: 'Add at least one tag (for example: robot, space).' };
	return { title, alt, category, licence, credit, tags };
}

// A lowercase file name stem from the title, such as "My cool robot!" -> "my-cool-robot"
const stem = (title: string): string =>
	title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 30) || 'picture';

// ---- adding, changing and removing pictures ----

// Checks, shrinks and adds a picture. Returns the new picture, or the words to show the mentor if
// it was refused (nothing is stored then).
export async function addImage(
	userId: string,
	file: File,
	fields: Fields
): Promise<{ image: UploadedImage } | { error: string }> {
	if (!uploadsReady())
		return { error: 'Uploads are not set up yet (the R2 settings are missing).' };
	const clean = await checkFields(fields);
	if ('error' in clean) return clean;

	const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
	if (!UPLOAD_EXTENSIONS.includes(extension))
		return { error: 'Only .svg, .webp, .png and .jpg files are allowed.' };
	if (file.size < 1) return { error: 'Choose a file.' };
	if (file.size > MAX_UPLOAD_BYTES)
		return { error: 'That file is over 4 MB. Make it smaller first.' };
	const made = await optimise(new Uint8Array(await file.arrayBuffer()), extension);
	if ('error' in made) return made;

	const bytes = made.data.length + (made.thumb?.data.length ?? 0);
	if ((await libraryBytes()) + bytes > MAX_LIBRARY_BYTES)
		return { error: 'The library is full (200 MB). Remove some pictures first.' };

	const base = `${stem(clean.title)}-${randomBytes(3).toString('hex')}`;
	const name = `${base}.${made.extension}`;
	const thumbName = made.thumb ? `${base}-t.webp` : null;
	// The files go to R2 first, so a picture is never listed without its files
	const failed = await putObject(name, made.data, made.contentType);
	if (failed) return { error: failed };
	if (made.thumb && thumbName) {
		const thumbFailed = await putObject(thumbName, made.thumb.data, 'image/webp');
		if (thumbFailed) {
			await deleteObject(name).catch(() => undefined);
			return { error: thumbFailed };
		}
	}
	try {
		const { rows } = await getPool().query<{ id: string }>(
			`insert into library_image
			   (title, alt, file, category, width, height, licence, credit, bytes, tags, thumb, thumb_w, thumb_h, added_by)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) returning id`,
			[
				clean.title,
				clean.alt,
				name,
				clean.category,
				made.width,
				made.height,
				clean.licence,
				clean.credit,
				bytes,
				clean.tags,
				thumbName,
				made.thumb?.width ?? 0,
				made.thumb?.height ?? 0,
				userId
			]
		);
		const found = await getImage(rows[0].id);
		if (!found) throw new Error('Saved but not found');
		return { image: found };
	} catch (err) {
		// The database failed, so take the files back out rather than leave them behind
		await deleteObject(name).catch(() => undefined);
		if (thumbName) await deleteObject(thumbName).catch(() => undefined);
		throw err;
	}
}

// Changes the words about a picture (title, alt text, group, licence, credit, tags). The picture
// itself is not changed. Built-in pictures cannot be edited. The page checks that the member is an
// Image curator, and any curator may change any picture. Returns undefined if it worked, or the
// words to show.
export async function updateImage(id: string, fields: Fields): Promise<string | undefined> {
	const image = await getImage(id);
	if (!image || image.builtin) return 'That picture is not there, or it is built into the site.';
	const clean = await checkFields(fields);
	if ('error' in clean) return clean.error;
	await getPool().query(
		`update library_image set title = $2, alt = $3, category = $4, licence = $5, credit = $6, tags = $7
		 where id = $1`,
		[id, clean.title, clean.alt, clean.category, clean.licence, clean.credit, clean.tags]
	);
	return undefined;
}

// Removes a picture: its files in R2 first, then its row. Pages that use a removed picture will show
// it broken. Returns false if it is not there or is built into the site.
export async function removeImage(id: string): Promise<boolean> {
	const image = await getImage(id);
	if (!image || image.builtin) return false;
	await deleteObject(image.file);
	if (image.thumb) await deleteObject(image.thumb);
	await getPool().query('delete from library_image where id = $1', [id]);
	return true;
}

// ---- groups (categories) ----

// A group's id is made from its first label and never changes, so renaming is safe
const categoryId = (label: string): string =>
	label
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 24);

const labelProblem = (label: string): string | undefined =>
	label.length < 2 || label.length > 24 ? 'A group name needs 2 to 24 characters.' : undefined;

export async function addCategory(label: string): Promise<string | undefined> {
	const problem = labelProblem(label);
	if (problem) return problem;
	const id = categoryId(label);
	if (!id) return 'Use some letters or digits in the name.';
	const { rowCount } = await getPool().query(
		`insert into image_category (id, label, position)
		 select $1, $2, coalesce(max(position), 0) + 1 from image_category
		 on conflict (id) do nothing`,
		[id, label]
	);
	return rowCount === 0 ? 'There is already a group like that.' : undefined;
}

export async function renameCategory(id: string, label: string): Promise<string | undefined> {
	const problem = labelProblem(label);
	if (problem) return problem;
	const { rowCount } = await getPool().query('update image_category set label = $2 where id = $1', [
		id,
		label
	]);
	return rowCount === 0 ? 'That group is not there.' : undefined;
}

// A group can only be removed when no picture is in it
export async function deleteCategory(id: string): Promise<string | undefined> {
	const used = await getPool().query('select 1 from library_image where category = $1 limit 1', [
		id
	]);
	if ((used.rowCount ?? 0) > 0) return 'Move or remove its pictures first.';
	await getPool().query('delete from image_category where id = $1', [id]);
	return undefined;
}
