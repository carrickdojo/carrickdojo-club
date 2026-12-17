// Makes the club's own tables in Neon (the ones that are not Better Auth's). Safe to run again:
// every statement says "if not exists", so it only makes what is missing.
// Run it with: pnpm run db:migrate   (run `pnpm run auth:migrate` first, because our tables point
// at Better Auth's "user" table)
//
// It needs DATABASE_URL (the direct address) in .env.local.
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

	// A ninja holds an achievement only once at a time (a taken-back one does not count)
	`create unique index if not exists achievement_award_active
		on achievement_award (user_id, achievement) where revoked_at is null`,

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
		role text not null check (role in ('mentor', 'ninja', 'safeguarding-officer')),
		outcome text not null check (outcome in ('ok', 'updated', 'needs-work')),
		note text,
		reviewer_id text references "user" (id) on delete set null,
		source text not null default 'site' check (source in ('site', 'reviews.md')),
		reviewed_at timestamptz not null default now()
	)`,
	`create index if not exists doc_review_page on doc_review (page, reviewed_at)`,

	// The commit the site was built from when the review was made, so a reviewer can be shown what
	// changed since. It is empty for imported reviews, and when the site runs on a laptop.
	`alter table doc_review add column if not exists commit text`
];

const pool = new pg.Pool({ connectionString, max: 1 });
try {
	for (const statement of statements) await pool.query(statement);
	console.log('DB migrate: done. The tables are up to date.');
} catch (err) {
	// The message never holds the database password
	console.error('DB migrate failed:', err instanceof Error ? err.message : 'unknown error');
	process.exitCode = 1;
} finally {
	await pool.end();
}
