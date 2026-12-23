// Makes the club's own tables in Neon (the ones that are not Better Auth's). Safe to run again:
// every statement says "if not exists", so it only makes what is missing.
// Run it with: pnpm run db:migrate   (run `pnpm run auth:migrate` first, because our tables point
// at Better Auth's "user" table)
//
// It needs DATABASE_URL (the direct address) in .env.local.
import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('DB migrate: DATABASE_URL is not set. Put it in .env.local.');
	process.exit(1);
}

// Each entry is one table. New tables for later steps are added to this list.
const statements = [
	// One profile per member. `user_id` is the same ID Better Auth gives the account, and the
	// profile is removed when the account is deleted. `avatar` holds a few part IDs, never an image.
	`create table if not exists profile (
		user_id text primary key references "user" (id) on delete cascade,
		nickname text not null,
		bio text not null default '',
		avatar jsonb not null default '{}'::jsonb,
		created_at timestamptz not null default now(),
		updated_at timestamptz not null default now()
	)`,

	// Who holds which role. One row each time a role is given. Ending a role sets `ended_at`, and the
	// row stays, so there is a history. `granted_by` is empty when the webmaster used the script.
	`create table if not exists role_grant (
		id bigint generated always as identity primary key,
		user_id text not null references "user" (id) on delete cascade,
		role text not null,
		granted_by text references "user" (id) on delete set null,
		granted_at timestamptz not null default now(),
		ended_at timestamptz
	)`,

	// A person can hold a role only once at a time (an ended role does not count)
	`create unique index if not exists role_grant_active
		on role_grant (user_id, role) where ended_at is null`,

	// Which belts a ninja has earned. Taking a belt back (a mistake) sets `revoked_at`, and the row
	// stays, so there is a history. `awarded_by` is empty when the webmaster used the script.
	`create table if not exists belt_award (
		id bigint generated always as identity primary key,
		user_id text not null references "user" (id) on delete cascade,
		belt text not null,
		awarded_by text references "user" (id) on delete set null,
		awarded_at timestamptz not null default now(),
		revoked_at timestamptz
	)`,

	// A ninja holds a belt only once at a time (a revoked belt does not count)
	`create unique index if not exists belt_award_active
		on belt_award (user_id, belt) where revoked_at is null`,

	// Which achievements a ninja has unlocked. The achievements themselves are listed in
	// src/content/achievements.json. Taking one back sets `revoked_at`, and the row stays.
	`create table if not exists achievement_award (
		id bigint generated always as identity primary key,
		user_id text not null references "user" (id) on delete cascade,
		achievement text not null,
		awarded_by text references "user" (id) on delete set null,
		awarded_at timestamptz not null default now(),
		revoked_at timestamptz
	)`,

	// Whether the member has seen the celebration for an award (the reveal that opens when they earn
	// something). Awards that existed before this column count as seen; new ones start unseen. The
	// second statement only changes the default for rows added from now on, so it is safe to repeat.
	`alter table achievement_award add column if not exists celebrated boolean not null default true`,
	`alter table achievement_award alter column celebrated set default false`,

	// A member can pin up to three of their achievements as favourites, shown first on their profile
	`alter table achievement_award add column if not exists pinned boolean not null default false`,

	// A ninja holds an achievement only once at a time (a taken-back one does not count)
	`create unique index if not exists achievement_award_active
		on achievement_award (user_id, achievement) where revoked_at is null`,

	// What a member has done that counts towards a Leaving Certificate Computer Science outcome (the
	// outcomes are in src/content/lc-cs-2027.json). One row per piece of evidence, so saving twice
	// changes nothing: `source` is the kind (today only "achievement", later quizzes and challenges)
	// and `source_id` which one (for an achievement, its id). `spec` is the specification's id, so a
	// later specification sits beside this one. The score is for quizzes later (correct out of total).
	// Topics and strands are not stored: they come from the specification file. The rows are the
	// member's own: they go when the account goes, and `pnpm run stats:rebuild` rebuilds them from the
	// awards.
	`create table if not exists outcome_evidence (
		user_id text not null references "user" (id) on delete cascade,
		spec text not null,
		outcome text not null,
		source text not null,
		source_id text not null,
		score_correct smallint,
		score_total smallint,
		earned_at timestamptz not null default now(),
		primary key (user_id, spec, outcome, source, source_id)
	)`,

	// A member who has asked to delete their account. The account stays, and can be saved by
	// cancelling, until `purge_after`. After that the webmaster runs `pnpm run accounts:purge`,
	// which deletes the account and everything that belongs to it.
	`create table if not exists account_deletion (
		user_id text primary key references "user" (id) on delete cascade,
		requested_at timestamptz not null default now(),
		purge_after timestamptz not null
	)`,

	// A person's check of a docs page. Reviews are only added, never changed or deleted, so the
	// history is kept. `page` is the page's slug, `role` is the kind of approver the review counts as
	// (as in the page's front matter), and `page_hash` is a fingerprint of the page text at the time,
	// so a later edit can be spotted. It is empty for reviews imported from the old log (reviews.md).
	// `reviewer_id` is empty for those too, and is set to empty if the reviewer's account is deleted.
	`create table if not exists doc_review (
		id bigint generated always as identity primary key,
		page text not null,
		page_hash text,
		role text not null check (role in ('mentor', 'ninja', 'safeguarding-officer', 'translator')),
		outcome text not null check (outcome in ('ok', 'updated', 'needs-work')),
		note text,
		reviewer_id text references "user" (id) on delete set null,
		source text not null default 'site' check (source in ('site', 'reviews.md')),
		reviewed_at timestamptz not null default now()
	)`,
	// Tables made before translators existed only allow three roles, so the rule is replaced with the
	// longer list (it does nothing new on a table that already has it)
	`alter table doc_review drop constraint if exists doc_review_role_check`,
	`alter table doc_review add constraint doc_review_role_check
		check (role in ('mentor', 'ninja', 'safeguarding-officer', 'translator'))`,
	`create index if not exists doc_review_page on doc_review (page, reviewed_at)`,

	// The commit the site was built from when the review was made, so a reviewer can be shown what
	// changed since. It is empty for imported reviews, and when the site runs on a laptop.
	`alter table doc_review add column if not exists commit text`,

	// Members' saved projects (a web page, pixel art, and so on). `data` is the project's content as
	// JSON, kept to 256 KB by the check below. Projects are private unless shared: `shared_all` means
	// every member can open it, `allow_clone` lets those who can open it make their own copy.
	// `cloned_from` points at the original (it is emptied if the original is deleted), and
	// `cloned_from_nickname` keeps the original owner's nickname, so the credit survives.
	// A project is deleted with its owner's account.
	`create table if not exists project (
		id uuid primary key default gen_random_uuid(),
		user_id text not null references "user" (id) on delete cascade,
		kind text not null,
		title text not null,
		data jsonb not null default '{}'::jsonb,
		shared_all boolean not null default false,
		allow_clone boolean not null default false,
		cloned_from uuid references project (id) on delete set null,
		cloned_from_nickname text,
		created_at timestamptz not null default now(),
		updated_at timestamptz not null default now(),
		check (octet_length(data::text) <= 262144)
	)`,
	`create index if not exists project_owner on project (user_id, updated_at)`,
	// The licence the owner chose (an ID from src/lib/projects.ts). 'unset' means not chosen yet.
	`alter table project add column if not exists license text not null default 'unset'`,

	// The project's friendly address, such as calm-red-fox-river (see src/lib/project-names.ts). It is
	// made once and never changes. The column is filled for old projects by nameProjects() below,
	// and only then made "not null", so this statement is safe to run on a table that already has rows.
	`alter table project add column if not exists slug text`,
	`create unique index if not exists project_slug on project (slug)`,

	// The member's motion settings (see src/lib/motion.ts): one choice for each part of the site that
	// moves. Empty means "follow my browser" for all of them.
	`alter table profile add column if not exists motion jsonb not null default '{}'::jsonb`,

	// The member's sound settings (see src/lib/sound.ts): a master volume and on or off for each part
	// of the site that makes sound. Empty means the defaults.
	`alter table profile add column if not exists sound jsonb not null default '{}'::jsonb`,

	// The member's look (see src/lib/look.ts): the colour scheme they chose, any colours they changed
	// and how round the corners are. Empty means the club's own look.
	`alter table profile add column if not exists look jsonb not null default '{}'::jsonb`,

	// How the member wants to be credited when they share something they made (see src/lib/credit.ts):
	// 'ninja' ("by a ninja"), 'nickname' or 'none'. New members start with 'ninja', so nobody is named
	// unless they choose it. A project can say something different (the next statement).
	`alter table profile add column if not exists credit text not null default 'ninja'`,

	// The credit choice for one project: 'default' means "use the member's choice on their profile",
	// otherwise 'ninja', 'nickname' or 'none'.
	`alter table project add column if not exists credit text not null default 'default'`,

	// Members' pixel art avatars: pictures they drew in the pixel art tool and saved as avatars (never
	// uploaded files). `data` is the picture in the pixel tool's format. An avatar can't be changed
	// once saved, only renamed or deleted, so its picture can be cached for good. A member's current
	// avatar is chosen in `profile.avatar` (its `pixelId`). Avatars go with the member's account.
	`create table if not exists avatar (
		id uuid primary key default gen_random_uuid(),
		user_id text not null references "user" (id) on delete cascade,
		title text not null,
		data jsonb not null,
		created_at timestamptz not null default now(),
		check (octet_length(data::text) <= 262144)
	)`,
	`create index if not exists avatar_owner on avatar (user_id, created_at)`,

	// One row for each member a project is shared with one by one. It goes when either side is deleted.
	`create table if not exists project_share (
		project_id uuid not null references project (id) on delete cascade,
		member_id text not null references "user" (id) on delete cascade,
		created_at timestamptz not null default now(),
		primary key (project_id, member_id)
	)`,
	`create index if not exists project_share_member on project_share (member_id)`,

	// A project a member has handed in: for an achievement, a belt, or to present to the room. `data`
	// is a copy (snapshot) of the project as it was handed in, so what the mentor looks at can't change
	// afterwards. `status` is pending, approved, changes (sent back), presented or withdrawn.
	// `project_id` is emptied if the project is deleted, and the whole row goes with the member's account.
	`create table if not exists project_submission (
		id uuid primary key default gen_random_uuid(),
		user_id text not null references "user" (id) on delete cascade,
		project_id uuid references project (id) on delete set null,
		title text not null,
		kind text not null,
		data jsonb not null,
		target text not null,
		target_id text,
		note text not null default '',
		status text not null default 'pending',
		decided_by text references "user" (id) on delete set null,
		decided_at timestamptz,
		decision_note text not null default '',
		created_at timestamptz not null default now()
	)`,
	`create index if not exists project_submission_member on project_submission (user_id, created_at)`,
	`create index if not exists project_submission_queue on project_submission (status, created_at)`,
	`create index if not exists project_submission_project on project_submission (project_id)`,

	// Sounds that members shared in the sound library. A sound is only its recipe of numbers (the
	// sound effect maker makes it again in the browser), so nothing is uploaded. `status` is pending,
	// approved, changes (sent back with a note), rejected or withdrawn. `user_id` is the maker: it is
	// emptied if they leave the club or stop sharing an approved sound, which then stays in the
	// library credited to "a ninja" (the licence lets other people keep using it). `credit` is how the
	// maker chose to be named (ninja, nickname or none); the nickname itself is read when it is shown.
	// `reported` is set when a member reports a sound in the library, and sends it back to the queue.
	`create table if not exists sound_submission (
		id uuid primary key default gen_random_uuid(),
		user_id text references "user" (id) on delete set null,
		project_id uuid references project (id) on delete set null,
		title text not null,
		effect jsonb not null,
		seconds real not null,
		licence text not null,
		credit text not null default 'ninja',
		status text not null default 'pending',
		reported boolean not null default false,
		decided_by text references "user" (id) on delete set null,
		decided_at timestamptz,
		decision_note text not null default '',
		created_at timestamptz not null default now()
	)`,
	`create index if not exists sound_submission_queue on sound_submission (status, created_at)`,
	`create index if not exists sound_submission_member on sound_submission (user_id, created_at)`,
	`create index if not exists sound_submission_project on sound_submission (project_id)`,

	// The sound library, modelled on the picture library (library_image above). The sound is a WAV
	// file in the Cloudflare R2 sounds bucket under the name in 'file', which is made of the title and
	// a random ending, so a name is never used twice. 'tags', 'builtin' and the groups work as they do
	// for pictures (built-in sounds come from src/content/library-sounds.json). 'peaks' is a small
	// picture of the sound for the gallery. A member's sound has 'credit_choice' (ninja, nickname or
	// none) and the nickname is read when the sound is shown, so it follows a change of nickname; a
	// curator's sound has its credit in words in 'credit'. 'added_by' is emptied if that account is
	// deleted: the sound belongs to the club. 'reported' is set when a member reports the sound, and a
	// Sound curator looks at it. 'submission_id' is the member's submission it came from, if any.
	`create table if not exists library_sound (
		id uuid primary key default gen_random_uuid(),
		title text not null,
		description text not null,
		file text not null unique,
		category text not null,
		seconds real not null,
		licence text not null,
		credit text not null default '',
		credit_choice text,
		bytes integer not null default 0,
		tags text[] not null default '{}',
		peaks integer[] not null default '{}',
		builtin boolean not null default false,
		reported boolean not null default false,
		added_by text references "user" (id) on delete set null,
		submission_id uuid,
		created_at timestamptz not null default now()
	)`,
	`create index if not exists library_sound_tags on library_sound using gin (tags)`,
	`create index if not exists library_sound_newest on library_sound (created_at desc)`,
	`create unique index if not exists library_sound_submission on library_sound (submission_id)
	   where submission_id is not null`,
	`create table if not exists sound_category (
		id text primary key,
		label text not null,
		position integer not null default 0
	)`,

	// Sounds that were approved before sounds became files (the first version kept only the recipe)
	// have no file yet. They go back to the queue, so a reviewer approves them again and the file is
	// written. (One whose maker had stopped sharing it is closed instead.) A sound a curator removes
	// from the library is marked 'rejected', never left 'approved', so this never touches it.
	`update sound_submission set status = case when user_id is null then 'withdrawn' else 'pending' end,
	   reported = false
	 where status = 'approved'
	   and not exists (select 1 from library_sound l where l.submission_id = sound_submission.id)`,

	// Pictures that mentors added to the picture library (the ones built into the site are in
	// src/content/images.json). The file itself is in the Cloudflare R2 bucket under the name in
	// 'file', which is made up of the title and a random ending, so a name is never used twice.
	// 'added_by' is emptied if that mentor's account is deleted: the picture belongs to the club.
	`create table if not exists library_image (
		id uuid primary key default gen_random_uuid(),
		title text not null,
		alt text not null,
		file text not null unique,
		category text not null,
		width integer not null,
		height integer not null,
		licence text not null,
		credit text not null,
		bytes integer not null,
		added_by text references "user" (id) on delete set null,
		created_at timestamptz not null default now()
	)`,

	// The picture library grows: a small copy (thumbnail) for lists, tags for finding pictures, whether
	// a picture is one built into the site (from src/content/images.json), and groups (categories) that
	// mentors can add and rename. The built-in pictures and groups are copied in below.
	`alter table library_image add column if not exists thumb text`,
	`alter table library_image add column if not exists thumb_w integer not null default 0`,
	`alter table library_image add column if not exists thumb_h integer not null default 0`,
	`alter table library_image add column if not exists tags text[] not null default '{}'`,
	`alter table library_image add column if not exists builtin boolean not null default false`,
	`create index if not exists library_image_tags on library_image using gin (tags)`,
	`create index if not exists library_image_newest on library_image (created_at desc)`,
	`create table if not exists image_category (
		id text primary key,
		label text not null,
		position integer not null default 0
	)`,

	// Lets the contact form limit how often one visitor can send. `visitor` is a scrambled (hashed)
	// version of the visitor's address, never the address itself, and rows older than a day are
	// deleted by the form. There is no message in it.
	`create table if not exists contact_attempt (
		id bigint generated always as identity primary key,
		visitor text not null,
		topic text not null,
		created_at timestamptz not null default now()
	)`,
	`create index if not exists contact_attempt_visitor on contact_attempt (visitor, created_at desc)`,

	// Which challenges a member has finished, for every kind of challenge (the terminal ones and the
	// Python ones). One row each; a challenge stays done. `set_id` and `challenge_id` are the ids in
	// src/content/challenges.json and python-challenges.json. Removed with the account.
	`create table if not exists challenge_done (
		user_id text not null references "user" (id) on delete cascade,
		set_id text not null,
		challenge_id text not null,
		done_at timestamptz not null default now(),
		primary key (user_id, set_id, challenge_id)
	)`,

	// A typing practice session the member chose to save (one that is not saved is forgotten, and
	// never reaches the database). `detail` holds the per-key numbers and the mix-ups, as JSON, kept
	// to 16 KB by the check below. It never holds what was typed. The speed and accuracy are worked
	// out by the server from the counts, not taken from the browser. A session is deleted by its
	// owner, or with the owner's account.
	`create table if not exists typing_session (
		id uuid primary key default gen_random_uuid(),
		user_id text not null references "user" (id) on delete cascade,
		lesson text not null,
		track text not null,
		level integer not null,
		duration_ms integer not null,
		chars integer not null,
		errors integer not null,
		wpm real not null,
		accuracy real not null,
		detail jsonb not null,
		created_at timestamptz not null default now(),
		check (octet_length(detail::text) <= 16384)
	)`,
	`create index if not exists typing_session_owner on typing_session (user_id, created_at desc)`,

	// A member's typing totals, in one small row, so the stats page needs one read and not one for
	// every session. It is updated each time a session is saved, and worked out again from the
	// sessions when one is deleted. It goes with the member's account.
	`create table if not exists typing_summary (
		user_id text primary key references "user" (id) on delete cascade,
		data jsonb not null,
		updated_at timestamptz not null default now(),
		check (octet_length(data::text) <= 65536)
	)`,
	// A draft of a content page, kept here until it is reviewed and published (drafts are private,
	// unlike branches in our public GitHub repository). `page` is the page's slug, `body` is the
	// text below the front matter and `fields` holds the front matter settings as JSON. `fingerprint`
	// is worked out from `body` the same way the build does it, so it can be compared with a review.
	// `base_commit` is the commit the site was built from when the draft was started. A page has one
	// open draft at a time: closing it (published or discarded) sets `closed_at`, and the row stays.
	// `editor_id` is emptied if the editor's account is deleted.
	`create table if not exists content_draft (
		id uuid primary key default gen_random_uuid(),
		page text not null,
		body text not null,
		fields jsonb not null default '{}'::jsonb,
		fingerprint text not null,
		base_commit text,
		editor_id text references "user" (id) on delete set null,
		created_at timestamptz not null default now(),
		updated_at timestamptz not null default now(),
		closed_at timestamptz,
		closed_as text check (closed_as in ('published', 'discarded')),
		check (octet_length(body) <= 400000),
		check (octet_length(fields::text) <= 16384),
		check ((closed_at is null) = (closed_as is null))
	)`,
	`create unique index if not exists content_draft_open on content_draft (page) where closed_at is null`,

	// A review made on a draft points at it, so the draft's text can be told apart from the text of
	// the site's build. It is empty for reviews made on the built page, and if the draft row is deleted.
	`alter table doc_review add column if not exists draft_id uuid references content_draft (id) on delete set null`,

	// Page slugs now start with their area. Before 20 December 2026 the docs had none ('how-to/x'
	// is now 'team/how-to/x'). This one-off rename of the old docs slugs only touches slugs that
	// still lack the prefix, so running it again changes nothing. The history is not otherwise changed.
	`update doc_review set page = 'docs/' || page
	 where page ~ '^(start-here|getting-set-up|how-it-works|technologies|how-to|standards|reference)/'`,
	`update content_draft set page = 'docs/' || page
	 where page ~ '^(start-here|getting-set-up|how-it-works|technologies|how-to|standards|reference)/'`,

	// The docs area was then renamed 'team' (also 20 December 2026). Same idea: only slugs that
	// still start with 'docs/' change.
	`update doc_review set page = 'team/' || substr(page, 6) where page like 'docs/%'`,
	`update content_draft set page = 'team/' || substr(page, 6) where page like 'docs/%'`
];

// Copies the groups and pictures built into the site (src/content/images.json) into the database,
// so the gallery can search them with the rest. Safe to run again: a group is only added if it is
// missing (a mentor may have renamed it), and a built-in picture is brought up to date with the file.
async function seedLibrary(pool) {
	const library = JSON.parse(
		readFileSync(new URL('../src/content/images.json', import.meta.url), 'utf8')
	);
	for (const [position, category] of library.categories.entries()) {
		await pool.query(
			'insert into image_category (id, label, position) values ($1, $2, $3) on conflict (id) do nothing',
			[category.id, category.label, position]
		);
	}
	for (const image of library.images) {
		await pool.query(
			`insert into library_image (title, alt, file, category, width, height, licence, credit, bytes, tags, builtin)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9, true)
			 on conflict (file) do update set title = $1, alt = $2, category = $4, width = $5, height = $6,
			   licence = $7, credit = $8, tags = $9, builtin = true`,
			[
				image.title,
				image.alt,
				image.file,
				image.category,
				image.width,
				image.height,
				image.licence,
				image.credit,
				image.tags
			]
		);
	}
}

// The same for the sound library (src/content/library-sounds.json): the groups are added if they are
// missing, and a built-in sound is brought up to date with the file.
async function seedSounds(pool) {
	const library = JSON.parse(
		readFileSync(new URL('../src/content/library-sounds.json', import.meta.url), 'utf8')
	);
	for (const [position, category] of library.categories.entries()) {
		await pool.query(
			'insert into sound_category (id, label, position) values ($1, $2, $3) on conflict (id) do nothing',
			[category.id, category.label, position]
		);
	}
	for (const item of library.sounds) {
		await pool.query(
			`insert into library_sound (title, description, file, category, seconds, licence, credit, tags, peaks, builtin)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
			 on conflict (file) do update set title = $1, description = $2, category = $4, seconds = $5,
			   licence = $6, credit = $7, tags = $8, peaks = $9, builtin = true`,
			[
				item.title,
				item.description,
				item.file,
				item.category,
				item.seconds,
				item.licence,
				item.credit,
				item.tags,
				item.peaks ?? []
			]
		);
	}
}

// A friendly name for every project that has none (the projects made before names existed).
// This is a small copy of makeProjectName() in src/lib/project-names.ts: keep the two in step.
const words = JSON.parse(readFileSync('src/content/project-words.json', 'utf8'));
const makeName = () =>
	[words.adjectives, words.colours, words.animals, words.places]
		.map((list) => list[randomInt(list.length)])
		.join('-');

async function nameProjects(pool) {
	const { rows } = await pool.query('select id from project where slug is null');
	for (const row of rows) {
		// Two projects can get the same name by chance: the unique index says no (23505), so try again
		for (let attempt = 0; attempt < 10; attempt++) {
			try {
				await pool.query('update project set slug = $1 where id = $2 and slug is null', [
					makeName(),
					row.id
				]);
				break;
			} catch (err) {
				if (!(err && err.code === '23505') || attempt === 9) throw err;
			}
		}
	}
	if (rows.length > 0) console.log(`DB migrate: gave ${rows.length} projects a friendly name.`);
}

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	for (const statement of statements) await pool.query(statement);
	await nameProjects(pool);
	// Every project has a name now, so from here on one is required
	await pool.query('alter table project alter column slug set not null');
	await seedLibrary(pool);
	await seedSounds(pool);
	console.log('DB migrate: done. The tables are up to date.');
} catch (err) {
	// The message never holds the database password
	console.error('DB migrate failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
