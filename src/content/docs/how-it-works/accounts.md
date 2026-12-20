---
title: Accounts and email sign-in
description: How email accounts work, how to try them on your laptop, and why they are off on the live site.
order: 7
level: intermediate
volatility: high
status: needs-review
published: false
assisted: true
related:
  [
    docs/how-it-works/sign-in-and-privacy,
    docs/how-it-works/branches-and-deploys,
    docs/standards/privacy-for-kids
  ]
tags: [sign-in, privacy]
icon: '🔐'
created: '2026-12-16'
updated: '2026-12-20'
revisions: 15
---

This page is about **email accounts**, the only way to sign in now. The old code from a slip of paper, and the polls that used it, have been removed (see [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy)).

Email accounts are a first step. There is **no public sign-up**: the webmaster makes each account (see below), and the member signs in, signs out and can reset their own password. There is no consent step yet.

## How it works

- The sign-in system is [Better Auth](https://www.better-auth.com), which runs inside our own site. No other company sees the accounts.
- Accounts are stored in our **Neon** Postgres database, in the EU (Frankfurt). The tables are `user`, `session`, `account` and `verification`.
- Passwords are stored as a **hash**, never as the password itself.
- After signing in, the browser keeps a cookie called `better-auth.session_token`. It is `HttpOnly`, so page scripts can't read it.
- Pages for a signed-in person are sent with `Cache-Control: private, no-store`, like the other personal pages.

## The pages

| Address              | What it does                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `/signin`            | Sign in with an email and password                                                                                    |
| `/forgot-password`   | Asks for an email address and sends a link to choose a new password                                                   |
| `/reset-password`    | Where that link lands: choose a new password                                                                          |
| `/mise`              | Your own profile: nickname, short bio, avatar, and a summary of your belts and achievements. "Mise" is Irish for "me" |
| `/mise/belts`        | Your belts                                                                                                            |
| `/mise/achievements` | Your achievements                                                                                                     |
| `/account`           | Account settings: privacy link, clear saved settings, sign out (here or everywhere) and delete the account            |
| `/api/session`       | Says whether someone is signed in and, if so, their nickname and avatar, for the header                               |
| `/api/auth/...`      | Better Auth's own address, used by the pages above                                                                    |

**Addresses are planned like this:** `/mise/...` is always your own pages, and `/members/[id]` will show other members. `/account/...` is for settings and personal data. `/mentor/...` is for mentor tools, with one role check for all of them. Sign-in is at the top, and the pages in `(member)` and the sign-in, forgot-password and reset-password pages are switched off while accounts are off (see `src/hooks.server.ts`).

**The profile** is one row per member in the `profile` table, made the first time they open the page. The nickname starts as the name the account was made with. The nickname can be up to 20 characters and the bio up to 160. Links, email addresses and phone numbers are refused, because other members will read these words. **The sidebar** shows on every member page. It starts collapsed to a strip of icons (Profile, Belts, Achievements, and Account at the bottom). Pointing at an icon shows its name, and the button at the bottom opens it. On a phone the menu button in the top bar opens it as a panel. It is the shadcn-svelte Sidebar (`src/lib/components/ui/sidebar/`), and our own part is `AppSidebar.svelte`. Profile, Belts and Achievements each have their own page. The profile also shows your belts and achievements as a summary.

**Making accounts.** There is no sign-up page, and Better Auth's own sign-up address (`/api/auth/sign-up/email`) is shut (`disableSignUp` in `src/lib/server/auth-config.ts`, so it answers "not enabled"). The webmaster runs `pnpm run accounts:create <email> "<Name>"` from the project folder. It makes the account with a random 16-character password, shows it **once** and does not save it. The member then uses **Forgot your password?** on `/signin` to choose their own. The script uses its own copy of the sign-in system with sign-up switched on for that run only. No role is given; use `pnpm run roles:grant` next.

**Roles** are kept in the `role_grant` table: who holds which role, when it started and when it ended. A member can hold several roles, and an ended role stays as history. The list of roles is in `src/lib/roles.ts`, and a role shows as a badge on the profile. A new account has no role. There is no admin screen yet, so the webmaster uses `pnpm run roles:grant <email> <role>` and `pnpm run roles:end <email> <role>` from the project folder.

**Belts** follow the CarrickDojo ninja advancement guidelines: white, yellow, blue, green, orange, red, purple and black, listed in `src/lib/belts.ts`. Each award is a row in the `belt_award` table (who, when, and when it was taken back, if it was). The profile shows a shelf: earned belts in colour, the next one outlined, the rest faded. For now the webmaster awards belts with `pnpm run belts:award <email> <belt>` and `belts:revoke`. The session counts in the list are not checked yet.

**Achievements** are listed in `src/content/achievements.json`: an ID, a title, a description, a category and an icon, and optionally `"secret": true` and `"auto": "<trigger>"`. An achievement with `auto` is given by the site itself the first time the member does something (the code calls `awardAuto(userId, '<trigger>')` in `src/lib/server/achievements.ts`, which gives each only once; today `avatar-saved`, `project-shared`, `web-page-saved` and the typing triggers `typing-first`, `typing-accurate`, `typing-improved`, `typing-streak` and `typing-code`), and can't be handed in for. The others are given by mentors, including when they approve a handed-in project. A mentor adds one through git, like a course page, and the webmaster approves it. The build stops if an entry is wrong, such as a repeated ID, an unknown icon or an unknown category. Each award is a row in the `achievement_award` table. The profile shows the unlocked ones grouped by category, newest first, with a count such as "2 of 9 unlocked". A secret achievement shows nothing, and is not counted, until it is unlocked. For now the webmaster awards them with `pnpm run achievements:award <email> <id>` and `achievements:revoke`. The icons are in `src/lib/achievement-icons.js`.

**Reviewing docs pages** is being moved from the log in `src/content/reviews.md` into the database. The **review queue** at `/review` lists the pages a member can review that need one: never reviewed, marked as needing work, edited since the last review, overdue, or due within 30 days. It is only for the `reviewer` and Safeguarding Officer roles, and shows "not found" to everyone else. A **Review** entry shows in the sidebar for them. Each row opens the **review screen** for the page at `/review/<page>`. It links to the page (on this site if it is published, and on GitHub at the commit the site was built from, because the text of an unpublished page is never on the live site), to the page's history, and to what changed since the last review. The reviewer chooses **Approve**, **Approve, after I fixed it** or **Needs work** (which needs a note) and saves. The review keeps the commit it was made against, in the `commit` column of `doc_review`. Notes are kept in the database and are shown only to reviewers. Approvals reach the live site when the webmaster runs `pnpm run reviews:export`, which writes them into `src/content/reviews.md` (no names, no notes), commits it and merges. The build reads that log and checks each approval's fingerprint against the page, so an edited page stops counting as reviewed, and a published safeguarding page without a current approval stops the build. The queue lists approvals that the site's log doesn't have yet. The role `reviewer` (given by the webmaster with `pnpm run roles:grant <email> <role>`) may review the pages a mentor approves, a **translator** (the roles `translator-en`, `translator-ga`, `translator-fr` and `translator-uk`) may review the typing texts (see the typing docs page) in their own language only, and a Safeguarding Officer may review any page. A page whose approver is `translator` needs a `language` in its front matter, and a translator's review is saved with the role `translator`. Ninjas can't review. A review is a row in the `doc_review` table: the page, who, the outcome, a note, and a fingerprint of the page text at the time. Rows are only added, never changed. The fingerprint is made at build time by the `pageHashes` plugin in `vite.config.ts` and leaves out the front matter, so an edit to the text voids a review but a date change does not. `pnpm run reviews:import` copies the old log into the table once, without fingerprints, so the history and the freshness badges are kept. Nothing yet changes what is published: that is still `published: true` in the page, committed by a person.

**Drafts of content** are being added, so pages can be edited and reviewed online. A draft is a row in the `content_draft` table: the page, the text below the front matter, the front matter settings, a fingerprint of the text (worked out as in `fingerprint()` in `src/lib/server/content-draft.ts`, which must match the build's fingerprint in `vite.config.ts`) and the commit the site was built from when the draft was started. A page has one open draft at a time. Drafts are private to the site, unlike branches in the public GitHub repository, and a draft changes nothing on the live site. The review screen shows a page's open draft in place of the built page, and the **Changes** tab compares it with the text the draft started from. A review of a draft is saved with the draft's fingerprint and the draft's ID (`doc_review.draft_id`), and with no commit, because the draft's text is not in a commit yet. The review form sends back the fingerprint of the text it showed (`seen`), and saving is refused if the text has changed since, so a review can never cover text the reviewer did not read. A draft is made on the review screen's **Edit** tab, by anyone who can review that page: it holds the text below the front matter (the settings can't be edited yet), and **Save draft** keeps or replaces the page's draft, which only `saveDraft` and `discardDraft` in `src/routes/(member)/review/[...slug]/+page.server.ts` change. The tab sends the fingerprint of the text it started from (`basis`), and saving is refused if the draft changed since, so one edit can't overwrite another. Only the size and the page are checked on saving: the build's full checks (links, callouts, diagrams) run when the page is built. **Discard the draft** closes it. The **Publish** tab on the review screen is only for the webmaster, who can open the review screen for any page (but can review or edit a page only with a reviewer role). It is a **preview** that writes nothing: it checks that a review of the page's exact text by its approver stands (and is not undone by a later "needs work"), that the page file in git has not changed since the draft was started, and then shows the change to the page file (`published: true` and the approved text) and the line that would be added to `src/content/reviews.md` (`publishPreview` in `src/lib/server/publish.ts`). Pages are published only from the **Publish** screen (`/publish`), in a batch: the webmaster ticks pages and `publishBatch` (same file) checks every page again against the latest main branch, then makes **one commit** to `main` through the GitHub API holding all the page files and all their review log lines, and closes the drafts as published. It is all or nothing: if any page fails its checks, nothing is written and the screen says which page and why. It needs `GITHUB_CONTENT_TOKEN`. It refuses if the page file in git is not exactly what the draft started from, or if main moved while it worked (the branch update is never forced). The page goes live when Vercel deploys the commit. The **Publish** screen (`/publish`, in the sidebar, webmaster only) shows where every page stands: counts (pages, live, not live, ready to publish, not reviewed, needs work, edited since review, overdue, due soon, open drafts), everything **ready to publish** in one list (each opens its Publish tab): pages approved for their current text, and review log lines for live pages whose approval the log in git does not have yet (shown as "Review log line only"), and a table by area. It is worked out by `siteStatus` in `src/lib/server/publish-status.ts` from `pageStatuses` in `doc-review.ts`, which the review queue uses too. It shows titles and numbers only: no page text and nothing about members. After a review is saved, the webmaster also gets a link to the Publish screen. **Check selected** (`checkBatch`) runs every check and every GitHub read for the ticked pages and writes nothing, and shows a pass or fail with the reasons for each page; a GitHub refusal shows its status, GitHub's own reason and a plain hint. The commit message is `Publish <page>` and holds no names. The function refuses to write any path that is not a Markdown page inside `src/content/` (`isContentPath`). That is a safeguard against a bug in the site, not against a leaked token: a GitHub token can't be limited to a folder, so the real limit must come from GitHub's own rules (a ruleset that restricts file paths, or pull requests with checks).

**Email** is sent through [Resend](https://resend.com), from `CarrickDojo <no-reply@updates.carrickdojo.com>` unless `EMAIL_FROM` says otherwise. The domain `updates.carrickdojo.com` is verified in Resend. The key is `RESEND_API_KEY`, made for this site on its own (don't reuse another app's key), kept in `.env.local` and in Vercel, never in git. Without the key the site works as before and just can't send email. `src/lib/server/email.ts` has `sendEmail`, and the password reset email uses it. `pnpm run email:test <address>` sends one test message to check the key and the domain. Mail goes to the address a member signed up with. For now only mentors have accounts. Before ninjas get accounts, the Safeguarding Officer must decide where their mail goes.

**Account settings** are at `/account`. They hold a link to the privacy page, **Clear saved settings** (forgets the day or night choice and the sidebar cookie in this browser, and does not sign you out), **Sign out**, and **Sign out everywhere**, which ends every sign-in on every device. **Delete my account** asks for the password again, then starts a **28-day** wait (`GRACE_DAYS` in `src/lib/server/deletion.ts`). The request is a row in the `account_deletion` table. During the wait the member can still sign in, a banner shows the date, and **Keep my account** cancels it. After 28 days the webmaster deletes the account with `pnpm run accounts:purge`, which shows what is due and changes nothing. `pnpm run accounts:purge --delete` removes the accounts for good, with the profile, avatar, roles, belts, achievements and sign-ins. Awards a member gave to others stay, with the giver left empty. There is no automatic purge yet. For now anyone signed in can delete their own account. A rule for parents of young ninjas is waiting for the Safeguarding Officer.

**Passwords.** On `/signin`, **Forgot your password?** goes to `/forgot-password`. The member gives their email, and the page always answers "If that email has an account, we have sent a link", so nobody can use it to find out who has an account. If there is an account, an email goes out with a link that works **once** and for **one hour**. The link opens `/reset-password`, where the member chooses a new password (8 to 128 characters, typed twice). Choosing it signs the member out on every device, and they sign in again with the new one. The reset needs `RESEND_API_KEY`; without it the page says email is not set up. A reset can be asked for **3 times every 10 minutes** from one address (on the live site; the limit is off while testing locally). The link is a token kept for the hour in Better Auth's `verification` table, and the page hides it from other sites (no-referrer). Someone who is signed in can change their password in the **Password** section of `/account`: they give the current one and a new one, and every other device is signed out. The settings are in `src/lib/server/auth-config.ts`.

**The header** shows the member's avatar and nickname instead of "My profile", fetched from `/api/session` in the browser, because most pages are built in advance.

**Giving awards** is done at `/mentor/award`. A mentor chooses a member (shown by nickname and avatar only, never a real name or email), then a belt or an achievement. The award is saved with who gave it. Who may award is decided by the club's rules in `src/lib/server/rules.ts`: today `mentor` and `technical-mentor` may award both. Later the club settings pages will change these rules, and that file will read them from the database. Nobody can award themselves, whatever their roles: that is a safeguarding rule written into the award code, not a setting. The award pages answer "not found" to everyone else, and check the role in the layout (`src/routes/(member)/mentor/+layout.server.ts`), in each page's `load` and in each action. A member appears in the list after opening their own profile once, because that is when their profile is made. Taking an award back is still done with the scripts (`pnpm run belts:revoke` and `pnpm run achievements:revoke`), and a belt needs one mentor, not two, for now.

The avatar is four choices (character, colour, hat and face) saved as a few IDs in the profile, never as an image. The server keeps only IDs on our lists (`src/lib/avatar.ts`), so nothing else can be saved. `Avatar.svelte` draws it. For now only you can see your profile. Belts and achievements come in later steps.

When someone signs in with a wrong password, or an email that has no account, they see the **same message**, so a stranger can't tell which accounts exist.

## Where the code is

| File                                        | What it does                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/lib/server/auth-config.ts`             | The Better Auth settings. Shared by the site and the migration script                                        |
| `src/lib/server/auth.ts`                    | Builds Better Auth for the site, and `accountsReady()`                                                       |
| `src/lib/server/db.ts`                      | The connection to Neon                                                                                       |
| `src/hooks.server.ts`                       | Finds who is signed in, and hands `/api/auth/...` to Better Auth                                             |
| `src/lib/server/profile.ts`                 | Reads and saves a profile, and checks the nickname and bio                                                   |
| `src/content/achievements.json`             | The list of achievements                                                                                     |
| `src/lib/achievements.ts`                   | Reads that list for the site                                                                                 |
| `src/lib/achievement-icons.js`              | The icons an achievement can use                                                                             |
| `src/lib/server/achievements.ts`            | Reads the achievements a member has unlocked                                                                 |
| `scripts/achievements.mjs`                  | Awards an achievement, or takes one back                                                                     |
| `src/lib/belts.ts`                          | The belts in order, shared by the site and the belts script                                                  |
| `src/lib/server/belts.ts`                   | Reads the belts a member holds now                                                                           |
| `scripts/belts.mjs`                         | Awards a belt, or takes one back                                                                             |
| `src/lib/roles.ts`                          | The list of roles, shared by the site and the roles script                                                   |
| `src/lib/server/roles.ts`                   | Reads the roles a member holds now                                                                           |
| `src/lib/server/rules.ts`                   | The club's award rules, and the check for who may award                                                      |
| `src/lib/server/members.ts`                 | Lists members by nickname and avatar, for the award pages                                                    |
| `scripts/roles.mjs`                         | Gives a member a role, or ends one                                                                           |
| `src/lib/avatar.ts`                         | The avatar parts and the check that keeps only known ones                                                    |
| `src/lib/components/Avatar.svelte`          | Draws an avatar as an SVG picture                                                                            |
| `src/routes/(member)/`                      | The signed-in area: its layout, which checks sign-in and draws the sidebar, and the account and `mise` pages |
| `src/routes/(public)/signin/`               | The sign-in page                                                                                             |
| `src/lib/components/AppSidebar.svelte`      | The sidebar's items                                                                                          |
| `src/lib/components/BeltShelf.svelte`       | The row of eight belts, used on the profile and belts pages                                                  |
| `src/lib/components/AchievementList.svelte` | The unlocked achievements, used on the profile and achievements pages                                        |
| `scripts/auth-migrate.mjs`                  | Makes Better Auth's database tables                                                                          |
| `scripts/db-migrate.mjs`                    | Makes the club's own tables, such as `profile`                                                               |

## Try it on your laptop

1. Make a Neon project and copy its **direct** and **pooled** connection addresses. Put them in `.env.local`, which git ignores. Never commit them.
2. Add a secret to `.env.local`: `BETTER_AUTH_SECRET`, at least 32 random characters. Make one with `openssl rand -hex 32`.
3. Make the tables, from the project folder: `pnpm run auth:migrate`. It is safe to run again, because it only makes what is missing. It needs Node 22.18 or newer.
4. Make the club's own tables: `pnpm run db:migrate`. Run it after step 3, and again whenever a new table is added. It is also safe to run again.
5. Make your own account: `pnpm run accounts:create <email> "<Name>"`. It shows a random password once. Start the site with `pnpm run dev`, open `/signin` and sign in with it.

On a laptop, accounts switch on by themselves when `DATABASE_URL` and `BETTER_AUTH_SECRET` are set. Without them the account pages show "not found" and the rest of the site works as before.

## Switching accounts on for a deployed site

On the live site accounts are **off** unless you set all of these in Vercel: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (for example `https://club.carrickdojo.com`) and `ACCOUNTS_ENABLED=true`. Without them `/account/...` and `/api/auth/...` give "not found", so accounts can't open by accident. The full list is in [Branches and deploys](/docs/how-it-works/branches-and-deploys). Don't switch them on for the live site until the Safeguarding Officer has agreed.

## Not done yet

- **Email is not checked.** The webmaster types the address when making the account, and nothing checks that it is real or that the member owns it. The first email they get is a password reset, which proves it in practice.
- **Roles are only labels so far.** Nothing is allowed or blocked by a role yet, there is no admin screen, and the two-person rules for sensitive roles are not built. How consent is kept is also still to do.
- **No accounts without an email,** for young ninjas. This is still to be decided.
- **Rate limiting** (stopping many wrong passwords) is on, but it counts in memory on each server. Before accounts go live, move it into the database.

## If something goes wrong

| What you see                            | What it means                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| `accounts:create` fails                 | The tables are missing (run `pnpm run auth:migrate`) or the database can't be reached |
| `Auth migrate: DATABASE_URL is not set` | `.env.local` is missing or has no `DATABASE_URL`                                      |
