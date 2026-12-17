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

SvelteKit 3, Svelte 5 (runes), Tailwind 4 with the typography plugin, mdsvex 1.0, TypeScript, deployed to Vercel with `adapter-vercel`. Email accounts use Better Auth with a Neon Postgres database in the EU. WordPress and the polling plugin are no longer used by the site.

## Branches and deploys

Work happens on `dev`. `main` goes live. A GitHub Action (`.github/workflows/main.yml`) copies `main` to `prod`.

## SvelteKit 3 gotchas

- Use `$app/env` (not `$app/environment`) and `$app/env/private` for environment variables, which are defined with `defineEnvVars` in `src/env.ts`.
- `Handle` comes from `@sveltejs/kit/hooks`.
- Imports use `#lib/...` and include the `.ts` extension.
- Pages use `PageProps` / `LayoutProps` from `./$types`, or ESLint can't resolve the types.
- Internal links must use `resolve()` from `$app/paths` with real route IDs, e.g. `resolve('/docs/tags/[tag]', { tag })`. A link to a content page uses its area's route, e.g. `resolve('/docs/[...slug]', { slug: page.slug })` or `resolve('/safeguarding/[slug]', { slug: page.name })`.
- If the editor shows errors but `pnpm run check` and `pnpm run lint` pass, restart the ESLint and Svelte language servers.

## Content (Markdown with mdsvex)

- All content is in `src/content/<area>/`, one Markdown file per page, with its picture beside it (`image` and `imageAlt` in the front matter). Docs: `src/content/docs/<section>/<page>.md`, with front matter `title`, `description`, `order`, `level`; sections are listed in `src/content/docs/sections.ts`. Safeguarding: `src/content/safeguarding/<page>.md`. Front page: `src/content/home/welcome-message.md`. Charter: `src/content/charter/club-charter.md`. Each area has a `section.ts` with its defaults. Routes are made by hand in `src/routes/`, only for the areas in use, and each shows its Markdown. No content goes in `src/routes`.
- **Pages are unpublished unless they say `published: true`.** Only a published page is on the live site, and a section can require a review first. Never publish a page for the user. The repository is public, so `published` is not privacy.
- The front page is a grid of `Tile`s (`src/lib/components/home/`, `+page.svelte`). News is `src/content/news.md` (items with a quoted `date` and `text`; read by `src/lib/news.ts`, which reports bad items and never stops the build). Motion is CSS only and must respect `prefers-reduced-motion`. `/register` is a holding page; `/our-approach` holds the data protection text.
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
- Pages are in two layouts: `src/routes/(public)/` and `src/routes/(member)/`. Put signed-in pages in `(member)`. `resolve()` needs the group in the route name, e.g. `resolve('/(public)/courses')`. Addresses: `/mise/...` is always the signed-in person's own pages, `/account/...` is settings and personal data, `/mentor/...` is mentor tools (its layout checks the role; each page's `load` and actions check it again, and awards are never given to yourself), and `/api/...` is for the site's own data calls. Account pages are switched off by route name in `src/hooks.server.ts`, not by address.
- Every page sits in a frame: header on top, footer at the bottom, and only `main` scrolls (`src/lib/components/ScrollMain.svelte`). Don't use `min-h-dvh` or `h-screen` inside a page, and don't put `<main>` in a page. To scroll to the top or to a heading, scroll that box, not the window.
- Our `muted` and `accent` colours are text and brand colours, so shadcn's `bg-muted` and `bg-accent` look different from stock. Check them when you add a component.

## Privacy rules (never break these)

- Never log a name, email address, password or sign-in cookie.
- A wrong email and a wrong password give the same message.
- The sign-in cookie is HttpOnly. Personal pages are sent with `Cache-Control: private, no-store`.
- Personas use generic words only, never real names or franchise names.

## Documentation

Nothing ships without documentation. Every new feature needs a docs page (or an update to one) and a changelog entry in `src/content/docs/reference/changelog.md`. See the docs in `src/content/docs/` for how pages are written.

Every docs page has `created` and `updated` dates. After editing any docs page, run `pnpm run docs:dates` so `updated` is today. Make new pages with `pnpm run docs:new`.
