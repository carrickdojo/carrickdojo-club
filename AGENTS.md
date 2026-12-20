# AGENTS.md

Guidance for AI coding agents (and a handy summary for people) working on the CarrickDojo club site.

## What this is

The website for the CarrickDojo coding club (CoderDojo, Carrick-on-Shannon), live at club.carrickdojo.com. **The site is for children: privacy and attention to detail come first.**

## Working rules

- **Package manager: pnpm.** The lockfile is `pnpm-lock.yaml`. Never use npm or yarn commands.
- **One step at a time.** Make one small change, then check it works. No big scripts.
- Always say which folder a command runs in, with a one-line description of what it does.
- Code must be Prettier-stable and pass `pnpm run check` and `pnpm run lint`.
- Don't assume tools or versions: check the docs for the versions in use.
- Keep defaults (names, labels, conventions) unless there is a reason to change them.
- Look at the evidence (the failing output, the log) before diagnosing, and say how confident you are.
- Follow how things are already done here before proposing a new approach.
- Optional extras are suggestions, never required steps.
- Instructions assume Linux and Firefox. Prefer open source.
- **Comment for beginners.** Many of our contributors are just starting to code. Every file starts with a short comment saying what it is for and where it fits. Every function, exported value and non-obvious block has a comment saying what it does and why, in plain words, with any jargon explained. Explain regular expressions (with an example of what matches), config options and workarounds. Don't comment what is already obvious. Update the comment when you change the code. See the docs page "Code standards".
- **Never commit secrets** (passwords, keys, tokens, the database address, the sign-in secret). They go in `.env`, which git ignores. gitleaks scans every push and, with `pnpm run hooks:install`, every commit. See the docs page "Secrets scanning".
- **Agents may read this repo but must not commit.** Webmaster makes all commits.

## Commands

Run all of these in the project folder.

| Command                                         | What it does                                                 |
| ----------------------------------------------- | ------------------------------------------------------------ |
| `pnpm run dev`                                  | Starts the dev server on http://localhost:5173               |
| `pnpm run check`                                | Syncs SvelteKit types, then type-checks with svelte-check    |
| `pnpm run lint`                                 | Prettier check, then ESLint                                  |
| `pnpm run format`                               | Rewrites files with Prettier                                 |
| `pnpm run docs:dates`                           | Fills in `created`/`updated` dates on docs pages             |
| `pnpm run docs:new -- <section>/<name> "Title"` | Makes a new docs page with good defaults                     |
| `pnpm run check:content`                        | Checks published pages for placeholders and missing alt text |
| `pnpm run build`                                | Production build (also checks content files)                 |
| `pnpm run check:build`                          | After a build: checks no unpublished text is in the output   |
| `pnpm run verify`                               | Dates, check, lint and build in one go, before a merge       |

## Stack

SvelteKit 3, Svelte 5 (runes), Tailwind 4 with the typography plugin, mdsvex 1.0, TypeScript, deployed to Vercel with `adapter-vercel`. Email accounts use Better Auth with a Neon Postgres database in the EU.

## Branches and deploys

Work happens on `dev`. `main` goes live. A GitHub Action (`.github/workflows/main.yml`) copies `main` to `prod`.

## SvelteKit 3 gotchas

- Use `$app/env` (not `$app/environment`) and `$app/env/private` for environment variables, which are defined with `defineEnvVars` in `src/env.ts`.
- `Handle` comes from `@sveltejs/kit/hooks`.
- Imports use `#lib/...` and include the `.ts` extension.
- Pages use `PageProps` / `LayoutProps` from `./$types`, or ESLint can't resolve the types.
- Internal links must use `resolve()` from `$app/paths` with real route IDs, e.g. `resolve('/team/tags/[tag]', { tag })`. A link to a content page uses its area's route, e.g. `resolve('/team/[...slug]', { slug: page.slug })` or `resolve('/safeguarding/[slug]', { slug: page.name })`.
- If the editor shows errors but `pnpm run check` and `pnpm run lint` pass, restart the ESLint and Svelte language servers.

## Content (Markdown with mdsvex)

- All content is in `src/content/<area>/`, one Markdown file per page, with its picture beside it (`image` and `imageAlt` in the front matter). Docs: `src/content/team/<section>/<page>.md`, with front matter `title`, `description`, `order`, `level`; sections are listed in `src/content/team/sections.ts`. A page's slug is its area and path (`safeguarding/reporting`, `team/how-to/add-a-docs-page`), used by `related`, `replacedBy` and the review log; only an area with a `sections.ts` has section folders. Learn (for ninjas and parents): `src/content/learn/<section>/<page>.md`, sections in `src/content/learn/sections.ts`. Safeguarding: `src/content/safeguarding/<page>.md`. Front page: `src/content/home/welcome-message.md`. Charter: `src/content/charter/club-charter.md`. Each area has a `section.ts` with its defaults. Routes are made by hand in `src/routes/`, only for the areas in use, and each shows its Markdown. No content goes in `src/routes`.
- **Pages are unpublished unless they say `published: true`.** Only a published page is on the live site, and a section can require a review first. Never publish a page for the user. The repository is public, so `published` is not privacy.
- The front page is a grid of `Tile`s (`src/lib/components/home/`, `+page.svelte`). News is `src/content/news.md` (items with a quoted `date` and `text`; read by `src/lib/news.ts`, which reports bad items and never stops the build). Motion is CSS only and must respect `prefers-reduced-motion`. `/register` is a holding page; `/our-approach` holds the data protection text.
- Web page playground (`WebPagePlayground.svelte`, `CodeEditor.svelte`, `src/lib/webpage.ts`, `src/lib/code-editor.ts`): CodeMirror is loaded only by dynamic import in `CodeEditor`. A web page project's `data` is `{ html, css, js }`; always pass saved data through `cleanWebPage`, and the `save` action checks owner, kind and size. Never run it outside `SandboxFrame`. For a new kind of tool, copy this pattern.
- Review screen (`/review`): shows the page being reviewed beside the form. Unpublished pages are never in the build, so `src/lib/server/review-source.ts` fetches the page's source from the public GitHub repo (raw, at the build's commit; the local file in dev) and `src/lib/review/markdown.ts` turns it into HTML (everything is escaped first, pictures never load). `src/lib/review/diff.ts` makes the Changes tab. Don't import page text into the build for this.
- Contact form (`/contact`, `src/routes/(public)/contact`, rules in `src/lib/contact.ts`, sending in `src/lib/server/contact.ts`): emails go through Resend to `hello@`, `webmaster@` or `safeguarding@` carrickdojo.com by topic. The Safeguarding topic has no message box, on purpose. Never save a message (only the hashed visitor ID in `contact_attempt` is kept, for a day), never log what a visitor wrote, and keep the note short and the sensitive-details notice.
- Typing practice (`src/lib/typing.ts`, `src/lib/typing-storage.ts`, `src/lib/server/typing.ts`, `src/lib/components/TypingPractice.svelte`, pages in `src/routes/(member)/typing/`): the time and words tests use random words from `src/content/typing-words.json` (`src/lib/typing-engine.ts`), and the lessons for the Learn kind are data in `src/content/typing.json`; both are checked by `scripts/check-content.mjs`. **Nothing is saved unless the member presses Save**: practising stays in the browser and makes no database calls. A saved test is named like `time-15-ga` (kind, amount, language) in the session's `lesson` column, with track `test`. Never query `typing_session` or `typing_summary` from a page, never add a page, role or report that shows another member's typing stats, never store what was typed (only per-key counts; the per-second chart numbers are not saved either), and never log it. `cleanSession` re-checks every saved session on the server and the speed and accuracy are worked out there. A save is one short transaction, so keep it that way (no reads or writes per key or per lesson). Achievements are the `typing-*` `auto` triggers, decided by `triggersFor`. Everything must keep working without colour, with a screen reader, and with no motion. The typing texts (poems, quotes, code) are pages in `src/content/typing-texts/` named `<language>-<kind>-<name>.md`, approved by the `translator` approver (a member needs `translator-<language>`) or a mentor for code; they are not shown on the site, must carry `citation` and `permission`, and must use keyboard characters only (`scripts/check-content.mjs`). The tool reads them through `virtual:typing-texts` (the `typingTexts` plugin in `vite.config.ts`: only published texts in a build, all in dev). Modes are time, quote, poem and code; every kind of test is saved by `testId` (`time-N-lang`, `timeq-N-lang`, `quote-N-lang`, the poem file stem, `code-<category>`) and `cleanTest` re-checks it. The member's choice of texts is kept only in `localStorage` (`typing:texts-off`), never on the server.
- Sandbox (`src/lib/components/SandboxFrame.svelte`, `src/lib/sandbox.ts`): the only way to run a member's code. Never render it with `{@html}` or your own iframe, and never add `allow-same-origin`, `allow-top-navigation`, `allow-forms`, `allow-popups` or `allow-modals` to the sandbox. After any change, run the check at `/projects/sandbox-test`: every line must say PASS. Fonts for the web page tool are WOFF2 files in `static/fonts` (licences in `static/fonts/licences`), shown through the Fonts snippets; the files are sent with a CORS header (`vercel.json` live, `fontHeaders` in `vite.config.ts` in dev) and the frames may load fonts only from the site's own address (`src/lib/fonts.ts`).
- Members' projects (`src/lib/server/projects.ts`, `src/lib/projects.ts`, pages in `src/routes/(member)/projects/`): all rules about who may see a project live in `projects.ts`; never query the `project` tables from a page or tool. Private by default, never public; Champion and Safeguarding Officer see any project read-only; copies follow the owner's setting. To add a kind of project, add a line to `PROJECT_KINDS` and a starter in `src/lib/starters.ts`. A copy keeps the original's licence. A tool that needs the whole screen uses focus mode (`src/lib/focus.svelte.ts`, with `src/lib/fullscreen.svelte.ts`) and must turn it off when it is removed; give every control help text (`helpAttrs`).
- Avatars (`src/lib/server/avatars.ts`, `src/lib/avatars.ts`, `src/lib/avatar.ts`): never query the `avatar` table from a page. Pixel avatars are only drawn in the pixel art tool, never uploaded, and only signed-in members can fetch their pictures. `Avatar.svelte` is the only place that draws an avatar. Keep `MIN_FRAME_MS` (no fast flashing). The avatar parts are our own drawings in `src/lib/pixel-parts.ts` (no copies of other people's characters; keep every avatar within 32 colours). Imported PNGs are read in the browser and never uploaded. Animated avatars: `animated` on `profile.avatar`, a GIF at `/avatars/<id>.gif` from `src/lib/server/gif.ts`, and `Avatar.svelte` picks still or moving with `motion.allowed('avatars')`. Pixel art pictures can have up to 5 layers (`layers` and per-frame `cels` in `src/lib/pixel.ts`; `parsePixel` works out the flat `pixels` from them, and `parseAvatarData` keeps only the flat picture). Stamps live in `src/lib/stamps.ts` and are shown by `StampGallery.svelte`, which must stay free of pixel tool code so other pages can use it. Anything new that moves on its own must ask `motion.allowed(...)` (`src/lib/motion.svelte.ts`) and be added to `MOTION_ASPECTS` in `src/lib/motion.ts`. The staff avatar page is `/staff/avatars`, behind `requireStaff`.
- Sionna the robot (`src/lib/mascot/`, mounted in `src/routes/+layout.svelte`): each act is one file in `characters/robot/acts/` (`defineAct`), found and checked by `acts.ts`, played by `Stage.svelte` with the Web Animations API; `robot.svg` parts are `data-part` groups. Never add sound, outside resources or markup in act text, and keep `author` to a nickname. She must respect `prefers-reduced-motion`, the footer switch and the quiet pages in `schedule.ts`. See the docs page "Add a mascot act".
- Session schedule (`src/content/sessions.md`) and polls (`src/content/polls/<slug>.md`): kept in git but **not used at the moment**, because polls and session codes were removed. Nothing reads or checks them.
- Front matter must use **block style**, not inline `{ ... }` objects.
- Dates and times in front matter must be quoted, e.g. `'19:00'`, `'2026-12-01'`.
- Content files are checked at build time. A mistake stops the build rather than breaking the live site.

## Email accounts

- Better Auth, in `src/lib/server/`, with accounts stored in Neon. The pages are `/signin`, `/forgot-password`, `/reset-password`, `/mise` (your own pages), `/account` (settings) and later `/members/[id]` and `/mentor/...`. They are **off** unless `DATABASE_URL` and `BETTER_AUTH_SECRET` are set, and on a deployed site also `BETTER_AUTH_URL` and `ACCOUNTS_ENABLED=true`.
- Never switch accounts on for the live site without the Safeguarding Officer's agreement.
- `pnpm run auth:migrate` makes Better Auth's tables, then `pnpm run db:migrate` makes the club's own (such as `profile`). Both read `.env.local`, which git ignores. `pnpm run accounts:create <email> "<Name>"` makes an account (there is no public sign-up) with a random password shown once. `pnpm run roles:grant <email> <role>` and `roles:end` give and end roles (listed in `src/lib/roles.ts`). `pnpm run belts:award <email> <belt>` and `belts:revoke` do the same for belts (`src/lib/belts.ts`). `pnpm run achievements:award <email> <id>` and `achievements:revoke` do the same for achievements (`src/content/achievements.json`). `pnpm run email:test <address>` sends one test email through Resend (needs `RESEND_API_KEY` in `.env.local`). `pnpm run reviews:import` copies the old review log (`src/content/reviews.md`) into the `doc_review` table once, and `pnpm run reviews:export` writes the reviews made on the site back into that log for the build (do not edit the log by hand). `pnpm run accounts:purge` lists accounts whose 28-day deletion wait is over; add `--delete` to remove them.

## Interface components

- UI parts come from shadcn-svelte (Bits UI and Tailwind), copied into `src/lib/components/ui/`. Add more with `pnpm dlx shadcn-svelte@latest add <name>` (config in `components.json`). That folder is generated: Prettier and ESLint skip it, so don't reformat it.
- Projects handed in for an achievement, belt or presentation are copies kept in `project_submission` (`src/lib/server/submissions.ts` holds the rules); mentors decide them at `/mentor/submissions` and `/mentor/present`. Achievements with `auto` in `achievements.json` are given by `awardAuto`, never handed in for.
- The picture library lives in the database (`library_image`, `image_category`; code in `src/lib/server/library.ts`, `image-optimise.ts` with `sharp`, `r2.ts`; rules in `src/lib/image-rules.js`). Everyone browses it at `/images`; only Image curators (role `image-curator`, any curator may change any picture) manage it at `/images/manage`; the role `image-helper` exists but has no powers yet (add by file, drag or Ctrl+V; uploads are made smaller, thumbnailed, and the original is not kept; files go to R2 with the four `R2_` settings in `src/env.ts`, never committed). The built-in pictures are in `src/content/images.json` (the files are only in the R2 bucket, never in git; `/images-source` is git-ignored for a local backup) and are copied into the database by `pnpm run db:migrate`. The sandbox allows images from that one `host` only. Members never upload pictures.
- The web page tool's snippets and examples are in `src/content/snippets.json` (checked by `scripts/check-content.mjs`; no network addresses, each part at most 24000 characters; `credit` and `needs` are optional). Add one by hand, or draft it with `pnpm run snippets:import <address or file>`, which prints and never writes.
- Pages are in two layouts: `src/routes/(public)/` and `src/routes/(member)/`. Put signed-in pages in `(member)`. `resolve()` needs the group in the route name, e.g. `resolve('/(public)/courses')`. Addresses: `/mise/...` is always the signed-in person's own pages, `/account/...` is settings and personal data, `/mentor/...` is mentor tools (its layout checks the role; each page's `load` and actions check it again, and awards are never given to yourself), and `/api/...` is for the site's own data calls. Account pages are switched off by route name in `src/hooks.server.ts`, not by address.
- Every page sits in a frame: header on top, footer at the bottom, and only `main` scrolls (`src/lib/components/ScrollMain.svelte`). Don't use `min-h-dvh` or `h-screen` inside a page, and don't put `<main>` in a page. To scroll to the top or to a heading, scroll that box, not the window.
- Every component must work in both the day and night themes. Use only the theme colours (`bg-bg`, `text-fg`, `text-muted`, `text-accent`, `border-muted/..`, and the shadcn tokens), never fixed colours such as `text-black` or `bg-white` (a white mat behind a transparent drawing is the one exception). A class name that is not a token fails silently and falls back to black text, so check new components in both themes.
- Our `muted` and `accent` colours are text and brand colours, so shadcn's `bg-muted` and `bg-accent` look different from stock. Check them when you add a component.

## Privacy rules (never break these)

- Never log a name, email address, password or sign-in cookie.
- A wrong email and a wrong password give the same message.
- The sign-in cookie is HttpOnly. Personal pages are sent with `Cache-Control: private, no-store`.
- Personas use generic words only, never real names or franchise names.

## Documentation

Nothing ships without documentation. Every new feature needs a docs page (or an update to one) and a changelog entry in `src/content/team/reference/changelog.md`. See the docs in `src/content/team/` for how pages are written.

Every docs page has `created` and `updated` dates. After editing any docs page, run `pnpm run docs:dates` so `updated` is today. Make new pages with `pnpm run docs:new`.
