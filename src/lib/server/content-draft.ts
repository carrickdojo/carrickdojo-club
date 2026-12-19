// Drafts of content pages, kept in the database until they are reviewed and published. A draft is
// private to the site, unlike a branch in our public GitHub repository. Server code only.
// Nothing here changes what the site publishes, and nothing calls it yet: the Edit screen and the
// Publish button come in later steps.
import { createHash } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { buildInfo } from '#lib/build-info.ts';
import { pageBySlug } from '#lib/content.ts';
import { getPool } from '#lib/server/db.ts';

// The most text a draft may hold. The database enforces the same limits.
export const MAX_BODY = 400_000;
const MAX_FIELDS = 16_384;

// A front matter setting: text, a number, true or false, or a list of text
type FieldValue = string | number | boolean | string[];
export type DraftFields = Record<string, FieldValue>;

export interface ContentDraft {
	id: string;
	page: string;
	body: string;
	fields: DraftFields;
	// Worked out from the body, in the same way as the build's fingerprint of a page
	fingerprint: string;
	// The commit the site was built from when the draft was started, if known
	baseCommit: string | undefined;
	updatedAt: Date;
}

/**
 * The fingerprint of some page text. It must match the build's fingerprint of a page
 * (`pageHashes` in vite.config.ts): the text below the front matter, with Windows line endings
 * changed to plain ones and the spaces at both ends trimmed, run through SHA-256. If one changes,
 * change the other.
 * @param body the text below the front matter
 */
export function fingerprint(body: string): string {
	return createHash('sha256').update(body.replaceAll('\r\n', '\n').trim()).digest('hex');
}

interface DraftRow {
	id: string;
	page: string;
	body: string;
	fields: DraftFields;
	fingerprint: string;
	base_commit: string | null;
	updated_at: Date;
}

const COLUMNS = 'id, page, body, fields, fingerprint, base_commit, updated_at';

function toDraft(row: DraftRow): ContentDraft {
	return {
		id: row.id,
		page: row.page,
		body: row.body,
		fields: row.fields,
		fingerprint: row.fingerprint,
		baseCommit: row.base_commit ?? undefined,
		updatedAt: row.updated_at
	};
}

// The open draft of a page, or undefined if it has none
export async function getDraft(slug: string): Promise<ContentDraft | undefined> {
	const { rows } = await getPool().query<DraftRow>(
		`select ${COLUMNS} from content_draft where page = $1 and closed_at is null`,
		[slug]
	);
	return rows[0] ? toDraft(rows[0]) : undefined;
}

/**
 * Saves a draft of a page: starts one, or replaces the page's open draft.
 * @param userId the member who made the edit
 * @param slug the page's slug
 * @param body the text below the front matter
 * @param fields the front matter settings
 */
export async function saveDraft(
	userId: string,
	slug: string,
	body: string,
	fields: DraftFields
): Promise<ContentDraft> {
	if (!pageBySlug(slug)) error(404, 'Not found');
	const fieldsJson = JSON.stringify(fields);
	if (body.length > MAX_BODY || fieldsJson.length > MAX_FIELDS) error(413, 'The draft is too big');
	// On a laptop the commit is 'local', which is no use to anyone, so it is not kept
	const commit = buildInfo.commitFull === 'local' ? null : buildInfo.commitFull;
	// A page has one open draft (the unique index), so a second save replaces the first. The commit
	// the draft started from is kept from the first save.
	const { rows } = await getPool().query<DraftRow>(
		`insert into content_draft (page, body, fields, fingerprint, base_commit, editor_id)
		 values ($1, $2, $3, $4, $5, $6)
		 on conflict (page) where closed_at is null
		 do update set body = $2, fields = $3, fingerprint = $4, editor_id = $6, updated_at = now()
		 returning ${COLUMNS}`,
		[slug, body, fieldsJson, fingerprint(body), commit, userId]
	);
	return toDraft(rows[0]);
}

// The fingerprint of every open draft, by page slug (a page with no open draft is not in it)
export async function openDraftFingerprints(): Promise<Record<string, string>> {
	const { rows } = await getPool().query<{ page: string; fingerprint: string }>(
		'select page, fingerprint from content_draft where closed_at is null'
	);
	return Object.fromEntries(rows.map((row) => [row.page, row.fingerprint]));
}

// Closes the open draft as published, once its text is in git. The row stays.
export async function closeDraftPublished(id: string): Promise<void> {
	await getPool().query(
		`update content_draft set closed_at = now(), closed_as = 'published'
		 where id = $1 and closed_at is null`,
		[id]
	);
}

// Throws the page's open draft away. The row stays, marked as discarded. Returns false if there
// was no open draft.
export async function discardDraft(slug: string): Promise<boolean> {
	const { rowCount } = await getPool().query(
		`update content_draft set closed_at = now(), closed_as = 'discarded'
		 where page = $1 and closed_at is null`,
		[slug]
	);
	return (rowCount ?? 0) > 0;
}
