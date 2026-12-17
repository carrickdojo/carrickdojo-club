---
title: Changelog
description: What changed on the site, why, and how important it was.
order: 2
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
icon: '📜'
created: '2026-11-23'
updated: '2026-12-17'
revisions: 35
---

Each entry records what changed, why, and how important it was.

Impact levels: **Critical** (security or site down) · **High** (broken feature) · **Medium** (new feature or improvement) · **Low** (cosmetic, tidy-up)

## 2026-12-17

- **Medium:** Approvals now reach the site. `pnpm run reviews:export` writes the reviews made on the site into `src/content/reviews.md`, with a fingerprint of each page's text. The build reads it: a page's status follows its reviews (no more `status: reviewed` by hand), a page edited after approval goes back to needs review and shows an "Edited since its last review" badge, and a published safeguarding page without a current approval stops the build. The queue shows approvals waiting for the next rebuild. The Review a docs page how-to is rewritten. _Why:_ reviewers approve on the site, and the webmaster's rebuild is what publishes it.
- **Medium:** A review screen for each page at `/review/<page>`: links to read the page (on GitHub for a page that isn't published), what changed since the last review, the earlier reviews, and a form to approve it or say it needs work. Reviews now keep the commit they were made on (run `pnpm run db:migrate`). _Why:_ reviewers can approve pages on the site. Nothing reads these approvals into the build yet.
- **Medium:** A review queue at `/review` for reviewers and Safeguarding Officers: the pages that need a review (never reviewed, needs work, edited since, overdue or due soon), most urgent first, with a **Review** entry in the sidebar. _Why:_ reviewers can see what needs checking. Approving from the queue comes next.
- **Medium:** The first step of reviewing docs pages on the site: a `reviewer` role, a `doc_review` table (run `pnpm run db:migrate`), a fingerprint of each page so an edit voids its review, and `pnpm run reviews:import` to copy the old log into the table. There are no screens yet, and `reviews.md` still decides what the build shows. _Why:_ reviews should be made by people with the right role on the site, and tied to the exact text they checked.
- **Medium:** A real account settings page at `/account`: a privacy link, **Clear saved settings** (forgets the day or night choice, so the site follows the computer again), **Sign out**, **Sign out everywhere**, and **Delete my account**. Deleting asks for the password and waits 28 days, with a banner and a **Keep my account** button. A new `account_deletion` table (run `pnpm run db:migrate`) and a script, `pnpm run accounts:purge` (add `--delete` to really delete). _Why:_ members must be able to leave and take their data with them, and a mistake must be undoable.
- **Low:** The header link now shows the member's avatar and nickname instead of "My profile". `/api/session` now returns the nickname and avatar as well as yes or no. _Why:_ it is clearer who is signed in.

## 2026-12-16

- **Medium:** A new header: icons, a sliding underline on the current page, a sticky bar, and **Sign in** and **Sign up** links on the right, or **Account** once signed in. They only show while email accounts are on. The **Polls** link is gone, because polls and session codes are being retired. A new `/account/status` address tells the header whether someone is signed in, with a yes or a no only. _Why:_ the club is moving from codes to accounts, and people need to find sign-in from every page.
- **Medium:** Email accounts, built on Better Auth and stored in Neon: sign up at `/account/signup`, sign in at `/account/signin`, and your account page at `/account`. They are **off** unless the database and secret are set, and on a deployed site also `BETTER_AUTH_URL` and `ACCOUNTS_ENABLED=true`, so the live site is unchanged. `pnpm run auth:migrate` makes the tables. New packages `better-auth` and `pg`. New docs page "Accounts and email sign-in" (not published) and five new environment variables. _Why:_ the club is moving from codes to accounts for everyone, with consent, and this is the first working piece.
- **Medium:** Courses at `/courses`, a new content area. The menu groups a course with its guides, and the landing page has a card for each course. The first course, Build a Web App, has a Ninja guide and a Mentor guide. A mentor must review a course page before it can be published. New docs page "Add a course page". _Why:_ the club is starting short courses, and ninjas and mentors need a guide for each, kept in one place with the same review process as the docs.
- **Low:** A "Courses" link in the header. _Why:_ readers can find the courses.
- **Low:** The Ninja guide has callouts, a contents list and a diagram of how a change reaches the live site. _Why:_ easier and more fun to read.
- **High:** The old code sign-in, polls, mentor page and projector screen are removed: `/signin`, `/polls`, `/mentor` and `/screen/polls`, the code behind them, the `dojo_signin` cookie, and the `CMS_URL` and `DOJO_POLLING_SECRET` settings. WordPress and its polls plugin are no longer used by the site. The poll questions and the session schedule stay in git, unused. The six pages about polls and sessions are marked deprecated, and the other docs, `AGENTS.md` and the README are updated. _Why:_ the club is moving to email accounts, and polls and session codes are parked.
- **Low:** Every command in the docs, `AGENTS.md`, the README and the code comments now says `pnpm` instead of `npm`, and the `verify` script uses `pnpm run`. _Why:_ the project already uses pnpm (`pnpm-lock.yaml`), so the old commands were wrong.
- **Medium:** A profile page for each signed-in member at `/account/profile`, with a nickname and a short bio, and a new `profile` table made by `pnpm run db:migrate`. _Why:_ the first step towards member profiles. Only you can see your own for now.
- **Medium:** An avatar builder on the profile page: pick a character, colour, hat and face, with a live preview and a Randomise button. It is saved as a few IDs, so no pictures are stored. _Why:_ a fun, private way for members to show who they are.
- **Medium:** Roles: a `role_grant` table, the list of roles in `src/lib/roles.ts`, role badges on the profile, and `pnpm run roles:grant` and `roles:end` for the webmaster. _Why:_ the base for belts and for deciding who may see or do what. Roles are only labels for now.
- **Medium:** Belts: the eight ninja belts from the CarrickDojo advancement guidelines, a `belt_award` table, a belt shelf on the profile, and `pnpm run belts:award` and `belts:revoke` for the webmaster. _Why:_ every ninja can see what they have earned and what is next. A mentor screen comes next.
- **Medium:** Achievements: a list in `src/content/achievements.json` that mentors add to, an `achievement_award` table, an achievements panel on the profile, and `pnpm run achievements:award` and `achievements:revoke`. The build checks the list. _Why:_ every ninja can see what they have unlocked. A mentor screen comes next.
- **High:** The site now has two layouts: `(public)` pages with the header, and a `(member)` area for signed-in people. Member pages are checked on the server in one place, and show a sidebar built from shadcn-svelte (collapsed to icons, remembers if you open it, a panel on phones). Addresses don't change. _Why:_ one gate and one frame for every member page, with no flash or extra request.
- **High:** The header is now always at the top and a new footer always at the bottom, and only the main part of each page scrolls. The footer has Privacy, Site information and About icons, the copyright (a link home), a day/night theme button and the build with a link to its commit. _Why:_ the menu and the footer links are always in reach, on every page. The page also scrolls back to the top when you go to another page.
- **Medium:** Privacy and About pages at `/privacy` and `/about`, written as drafts. They stay unpublished until the Safeguarding Officer (Privacy) and the mentors (About) have read them, and the footer shows their icons only once they are published.
- **Medium:** Belts and Achievements have their own pages, `/account/belts` and `/account/achievements`, in the sidebar. The profile still shows both as a summary.
- **Low:** The theme choice is kept in the browser under the name `theme`. It is described in the privacy docs.
- **High:** The account addresses were tidied: sign-in and sign-up are now `/signin` and `/signup`, your own pages are `/mise`, `/mise/belts` and `/mise/achievements` ("mise" is Irish for "me"), `/account` is for settings only, and the "who is signed in" check is `/api/session`. The header link is now "My profile". Pages in `(member)` are switched off by route name when accounts are off, so a new member page is covered automatically. _Why:_ one consistent plan for addresses before more pages are added.
- **High:** Mentors can give belts and achievements at `/mentor/award`: choose a member by nickname and avatar, then an award they don't have yet. Each award records who gave it. Only the roles named in the club's rules (today `mentor` and `technical-mentor`) see the Award entry in the sidebar or can open the page, and nobody can award themselves. The rules are kept in one file, ready for the club settings pages to change later. _Why:_ awards no longer need the webmaster to run a script.

## 2026-11-29

- **Low:** The docs now cover the secrets scan and pre-commit check (Branches and deploys, Laptop setup, Architecture, Troubleshooting, README), how `prod` is made and why, how `revisions` is counted, and the final content layout. _Why:_ nothing should be without documentation.
- **Low:** Fixed `npm run docs:dates` adding one to every page's revisions each time its changes were committed. A number it saves now includes the commit you are about to make, so a second run changes nothing. _Why:_ the count kept climbing without any change to the pages.
- **Medium:** Secrets scanning with gitleaks. GitHub scans every push to `dev` and `main`, and every pull request, for passwords, keys and tokens. An optional pre-commit hook (`npm run hooks:install`) stops a secret before it is committed. New docs page "Secrets scanning". _Why:_ the repository is public and the site is for children, so a leaked secret must never reach GitHub.
- **Low:** A project rule that all code is commented for people new to programming: a note at the top of every file, and the what and why of every function and tricky block. Added to `AGENTS.md` and the Code standards page. _Why:_ many of our contributors are just starting out, and the code is part of how they learn.
- **Medium:** All content now lives in `src/content/<area>/`: the docs, the safeguarding pages, the welcome message on the front page and the charter, one Markdown file per page with its picture beside it. The routes are made by hand, only for the areas in use, and each shows its Markdown. The collection list, the route matcher and the shared loader's list of folders are gone: a folder with a `section.ts` is an area. Every address stays the same. Added a sample welcome message (not published) with a picture, and a charter skeleton (not published). _Why:_ one place for all content, easy to find, with no content hidden inside `src/routes`.
- **Medium:** A `published` setting on every page, `false` unless set. A page that isn't published is only shown in `npm run dev`, and its text is left out of the live site. It replaces `status: draft`. All docs are published, the safeguarding pages are not. _Why:_ unfinished pages, especially safeguarding, can't go live by accident.
- **Medium:** An `approver` for each page (a mentor, or the Safeguarding Officer) and an `audience` label. A safeguarding page can't be published until the Safeguarding Officer has reviewed it. Also `menuTitle`, `image`, `imageAlt`, `source` and `license`. _Why:_ the right person must sign off the right pages, and readers can see who a page is for.
- **Medium:** The build checks that a published page has no placeholders such as `TODO`, that every picture has a description, and, after the build, that no text from an unpublished page is in the output. `npm run check:content` and `npm run check:build` run them by hand. _Why:_ the build catches mistakes people would miss.
- **Low:** The "docs" code is renamed to "content": `src/lib/docs.ts` is now `src/lib/content.ts`, `DocMeta` is `ContentMeta` and `DocBadges.svelte` is `ContentBadges.svelte`. Nothing changes on the site, and `/docs` stays as it is. _Why:_ the loader serves all site content, so the old name was misleading.
- **Low:** A written plan to rename the "docs" code to "content" (`docs.ts` to `content.ts`), with `/docs` staying as it is, on the Change proposals page. Nothing is renamed yet. _Why:_ the loader now serves all site content, so its name is misleading.
- **Medium:** Content collections: any folder of Markdown in `src/content/` can become public pages (`/safeguarding`, `/charter`) or front page sections, with one loader, menu and review process. Safeguarding moved onto it, the charter has its own collection (no pages yet), and the health page covers every collection. _Why:_ one general solution instead of a copy for each part of the site.
- **Low:** Tidier badges, matching docs and safeguarding menus with a highlighted current page, and cards on the safeguarding landing page. _Why:_ easier to read and to find your way around.
- **Medium:** Safeguarding pages at `/safeguarding`, kept apart from the docs but checked and reviewed the same way. Three pages (what it is, volunteer requirements, email and social media) are moved from the main site and wait for the Safeguarding Officer's review. "Reporting a concern" is a draft with placeholders. There is no header link yet. _Why:_ safeguarding moves to the club site as short public pages.
- **Low:** `npm run verify` runs the docs dates, lint, check and build in one go. _Why:_ one command before a merge, and the dates are never forgotten.
- **Medium:** Tag pages at `/docs/tags/[tag]` and a tag index at `/docs/tags`. Tag badges link to them. _Why:_ readers can find pages by topic across sections.
- **Medium:** Docs health page at `/docs/health`, listing pages that are overdue, drifted, not reviewed or orphaned. _Why:_ mentors can see what needs attention without opening every page.
- **Medium:** Badges under each docs page title, with icons: status, freshness (fresh, review due soon or overdue), "Trusted by a mentor" with the review date, a ninja check, tool version drift, AI help and tags. Freshness replaces showing volatility. _Why:_ readers can see at a glance how far to trust a page.
- **Low:** Docs pages show a Revisions count in the footer, filled in by `npm run docs:dates`. _Why:_ readers can see how much a page has been worked on.
- **Medium:** Docs for how the site works (architecture, deploys, Markdown content, sessions, polls, sign-in and privacy, the projector screen), getting set up, testing polls at home, how-to guides, standards and technologies. _Why:_ nothing should be without documentation, and new team members need to find their way around.
- **Low:** `AGENTS.md` for AI agents, a one-line `CLAUDE.md`, and a full README. _Why:_ one place that says how we work.
- **Low:** Troubleshooting entries for build date errors, rejected sign-in codes, a dev server clash on port 5173 and an `app.d.ts` lint error. _Why:_ we hit these ourselves.
- **Low:** Docs and README point to the official plugin repo, `carrickdojo/carrickdojo-headless-wordpress-plugin`. _Why:_ all official repos are in the carrickdojo organisation.
- **Low:** Menu on every safeguarding page, eight draft skeleton pages for the Safeguarding Officer to complete, and draft safeguarding pages hidden from the live site. _Why:_ children's safeguarding pages must not go live unfinished.

## 2026-11-24

- **Medium:** Projector screen at `/screen/polls`, for the screen and mentor codes: a live turnout bar, a countdown ring, results that appear when a poll closes, and updates every 30 seconds. _Why:_ the whole room can follow the polls, and only totals are shown while a poll is open.
- **Low:** Shared `PollResults` component, used by the questionnaire page and the projector screen. _Why:_ one place to change how results look.
- **Medium:** Polling client brought in line with polling plugin v0.4.0: member, mentor and screen codes, and the `X-Polling-Secret` header. _Why:_ the site and plugin must speak the same API.
- **Medium:** Questionnaire page `/polls/[slug]`: voting with a sign-in token, results after closing, and only the total shown when there are fewer than 5 votes. _Why:_ protects children's privacy.

## 2026-11-23

- **High:** Sign-in at `/signin` with the code from a slip. The `dojo_signin` cookie is HttpOnly and ends after 10 minutes idle, and personal pages are sent with `Cache-Control: private, no-store`. _Why:_ club laptops are shared, so one child's sign-in must never be seen by another.
- **Medium:** Polls dashboard at `/polls`, listing today's questionnaires with "Voted ✓" and an **I'm finished** sign-out button. _Why:_ simple for children to use.
- **Medium:** Session schedule in `src/content/sessions.md` (Tuesday 19:00-20:00, plus breaks), read by `src/lib/server/sessions.ts`. In local development every date counts as a session. _Why:_ the site knows when a session is on, and the team can test at home.
- **Medium:** Poll questionnaires as Markdown in `src/content/polls/`, checked when the site is built. _Why:_ a mistake stops the build instead of breaking the live site.
- **Medium:** Fresh SvelteKit 3 scaffold (TypeScript, Tailwind 4, ESLint, Prettier, Vercel adapter), replacing the test build. _Why:_ start clean on current best practice.
- **Low:** Holding page with day/night theme that follows the OS setting. _Why:_ the site is live, so it needs an acceptable landing page while we build.
- **Medium:** Server-only CMS module (`src/lib/server/cms.ts`) with the URL set in `src/env.ts`. _Why:_ one place for WordPress calls, consistent errors, and nothing CMS-related sent to the browser.
- **Medium:** Added mdsvex 1.0 (via `npx sv add mdsvex`) so `.md` files can be pages or imported into Svelte files as components. _Why:_ lets the web team edit content in Markdown.
- **Medium:** Docs section at `/docs`: Markdown pages in `src/content/docs/`, prerendered, with front matter for title, order and level. Changelog and troubleshooting moved into it. _Why:_ learning docs for the web team, easy to edit.
- **Low:** Site header with nav, a skip link and the current page highlighted (`aria-current`). _Why:_ navigation and accessibility.
- **Low:** Fixed type and lint issues: `.ts` extensions on `#lib` imports, typed `PageProps`, and `resolve()` for internal links. _Why:_ no technical debt from the start.
- **Low:** Docs sidebar and breadcrumbs, generated from the folder structure and front matter. Typography plugin styles Markdown in both themes. _Why:_ easy navigation; adding a page only needs a `.md` file.
- **Low:** Site information page (`/docs/reference/site-information`): build time, branch, commit and installed versions, baked in at build time via Vite `define`. _Why:_ always-accurate record of what's running.
