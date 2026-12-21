---
title: Architecture overview
description: The big picture, which parts of the system do what, and where the code lives.
order: 1
level: beginner
volatility: medium
status: needs-review
published: true
assisted: true
tags: [content]
icon: '🏗️'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 26
---

The club site has two parts that work together.

| Part              | What it is                                                          | Where it lives                           |
| ----------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| **The club site** | The SvelteKit website you are reading, running on Vercel            | `carrickdojo/carrickdojo-club` on GitHub |
| **The database**  | Neon Postgres in the EU (Frankfurt). It holds email accounts, if on | Neon                                     |

## How a request flows

1. A browser asks the club site for a page.
2. Most pages are built in advance from Markdown files in git, so they need nothing else.
3. Pages that need to know who you are (such as `/mise`) ask the database, through server code in `src/lib/server/`. That code can never be sent to the browser, and it is where the database address and the sign-in secret are used.

## What lives where

| What                                        | Stored in             | For how long                 |
| ------------------------------------------- | --------------------- | ---------------------------- |
| Docs, safeguarding, charter, poll questions | Markdown files in git | Permanently                  |
| Email accounts (when switched on)           | Neon Postgres         | Until the account is deleted |

Pages are in git, so every change is reviewed, tested at build time and has a history.

## The code

| Folder                | Contents                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`         | Pages, in two layouts: `(public)` and `(member)` (see Two layouts below)                                                               |
| `src/lib/server/`     | Server-only code: the sign-in system (Better Auth), the database, helpers                                                              |
| `src/lib/components/` | Shared components such as the header and icons                                                                                         |
| `src/content/`        | Markdown content: docs, courses, safeguarding, home, charter, polls and the session schedule (the last two are not used at the moment) |
| `src/hooks.server.ts` | Runs on every request: finds who is signed in, sets cache headers                                                                      |
| `src/env.ts`          | The environment variables the site understands                                                                                         |
| `scripts/`            | Helpers that run with pnpm: docs dates, content checks, the build check, the database tables                                           |
| `scripts/hooks/`      | The optional pre-commit check for secrets                                                                                              |
| `.github/workflows/`  | GitHub Actions: copy `main` to `prod`, and scan for secrets                                                                            |
| `.gitleaks.toml`      | The settings for the secrets scan                                                                                                      |

## The page frame

Every page has the same frame, set up in `src/routes/+layout.svelte`: the header at the top, the footer at the bottom, and a row between them for the page. Only the main part of the page scrolls (`src/lib/components/ScrollMain.svelte`), so the header and footer never move. A page that needs the whole window can opt out later with a SvelteKit layout reset.

The row is filled by one of two layouts. The pages sit in two folders under `src/routes/`, and the folder names in brackets are not part of the address, so `src/routes/(public)/courses/` is still `/courses`.

- **`(public)`** is the home page (a bento grid of tiles, see below), docs, courses, safeguarding, the charter, Privacy, About, and the sign-in pages. They are built in advance and shared by everyone.
- **`(member)`** is the signed-in area: `/mise` (your own pages), `/account` (settings), `/mentor/...` (mentor tools, behind a role check in its own layout) and the pages added later. Its layout stops anyone who isn't signed in (see `+layout.server.ts` in that folder), so a new page here is protected without extra code. It shows the sidebar beside the page, and reads the sidebar's open/closed state from a cookie on the server.
- **To add a member page:** make a folder in `src/routes/(member)/`, then add a line to `items` in `src/lib/components/AppSidebar.svelte`.

**Members' projects** (`src/lib/server/projects.ts`, pages in `src/routes/(member)/projects/`) are saved work that tools will plug into: a `project` table (owner, kind, title, JSON content) and a `project_share` table. Projects are private to the owner unless shared with chosen members or with all members; Champions and Safeguarding Officers can open any project read-only; copies follow the owner's setting; nothing is public. Limits: 50 projects each, 256 KB each (the size is enforced by the database). Both tables are deleted with the owner's account. The first tool on them is the web page playground (`WebPagePlayground.svelte`, `CodeEditor.svelte`, `src/lib/webpage.ts`, `src/lib/code-editor.ts`): CodeMirror 6 editors for HTML, CSS and JavaScript, Run in the sandbox, and Save into the project's `data` as `{ html, css, js }`. The second is the pixel art tool (`PixelEditor.svelte`, `src/lib/pixel.ts`): a canvas editor whose `data` is `{ w, h, palette, frames: [{ pixels, ms }] }` (older saves with one `pixels` text are read as one frame), checked by `parsePixel` on every save. With more than one layer it also has `layers` and each frame has `cels` (one run length packed text per layer, `packRle`), and `parsePixel` works the frame's flat `pixels` out from them. The editor keeps `cels[frame][layer]` and one working list for the layer being drawn on. Stamps come from `src/lib/stamps.ts` through the reusable `StampGallery.svelte`; text uses `src/lib/pixel-font.ts`. The project page's title bar edits the title and licence through the `rename` and `relicense` actions, and Share and Delete open `Sheet` panels. Both use the shared `SaveButton.svelte`. A tool can ask for the whole window with `focus.on` (`src/lib/focus.svelte.ts`): the root layout then slides the header away (`AutoHide.svelte`) and removes the footer, and the tool must switch it off when it goes. The tools and the footer button share the browser's full screen through `src/lib/fullscreen.svelte.ts`; the tool turns focus mode on while the browser is full screen. Help mode (`src/lib/help.svelte.ts`, texts in `src/lib/pixel-help.ts`) shows what a control does when it is pointed at. Projects also have a `license` column set by the owner and kept by copies. **Pixel art avatars** (`src/lib/server/avatars.ts`, `src/lib/avatars.ts`, the page `src/routes/(member)/avatar/`) are pictures saved from the pixel art tool into an `avatar` table (up to 50 each, never uploaded). A member's current avatar is `profile.avatar` with an optional `pixelId`, so every place that shows an avatar keeps working. `Avatar.svelte` shows `/avatars/<id>.png`, a PNG drawn by `src/lib/server/png.ts` for signed-in members only (the route is the one exception to the no-cache rule in `hooks.server.ts`, because a saved avatar never changes). Avatars can be built from parts in the pixel art tool (`pixel-parts.ts`, `AvatarParts.svelte`, drawn only at 64 × 64), a small PNG can be imported as pixels (`pieceFromRgba`, in the browser only), and `/staff/avatars` (behind `requireStaff`) lets Champions and Safeguarding Officers see and delete any avatar. An avatar with several frames is also served as a GIF (`src/lib/server/gif.ts`, our own small encoder) and `profile.avatar.animated` says so. Whether anything that moves does so is decided by `src/lib/motion.ts` and `src/lib/motion.svelte.ts`: the member's choices live in `profile.motion` (one of follow the browser, always or never for each part: animated avatars, Sionna and sliding panels), arrive through `/api/session`, and are combined with the browser's own setting. The page "Member avatars" has the rules (not yet published, so it has no link). The page "Members' projects" has the rules (not yet published, so it has no link). **Snippets** for the web page tool are in `src/content/snippets.json`, read by `src/lib/snippets.ts` and shown by `SnippetGallery.svelte`; the build checks the file, and `scripts/snippets-import.mjs` makes drafts from a page. **Handing in** (`src/lib/server/submissions.ts`, `src/lib/submissions.ts`, table `project_submission`) keeps a copy of a project for a mentor to approve, send back or present; the rules (10 waiting, no repeats, nobody decides their own) are in that one file, and mentor pages are `/mentor/submissions` and `/mentor/present` (shown by `SubmissionView.svelte`). Card pictures come from `src/lib/thumbnail.ts` and `ProjectThumb.svelte`.

**Typing practice** (`src/lib/typing.ts`, `src/lib/typing-storage.ts`, `src/lib/server/typing.ts`, `src/lib/components/TypingPractice.svelte`, pages in `src/routes/(member)/typing/`) lets members practise typing in the browser and save a finished lesson only if they choose to. The lessons are in `src/content/typing.json` (checked by the build). A saved session is a row in `typing_session` (numbers for each key and mix-up, never what was typed), and the member's totals are one row in `typing_summary`, so the stats page reads one small row. The server checks every saved session again and works the speed and accuracy out itself. Only the member can read their own rows, and both tables are deleted with the account. The page "Typing practice" has the rules (not yet published, so it has no link).

**The sandbox** (`src/lib/components/SandboxFrame.svelte`, `src/lib/sandbox.ts`) is the one safe box that runs code members write: an iframe with `sandbox="allow-scripts"` (no `allow-same-origin`, so it has no access to the site) and a Content Security Policy of `default-src 'none'` (no network). It talks to the page only through `postMessage` console lines. The page `/projects/sandbox-test` runs a self-check that should print PASS on every line. The page "Running members' code safely" has the rules (not yet published, so it has no link).

**Sionna the robot** is a small animation system in `src/lib/mascot/`, mounted once in `src/routes/+layout.svelte` so that it works on every page. `Stage.svelte` makes the robot run in along the top edge of the footer from the left or right, stop in the middle, do an **act**, and run away. An act is one file in `src/lib/mascot/characters/robot/acts/`: a plain description of steps (which part of the robot, which keyframes, how long) that the stage plays with the browser's own animation tool, so there is no animation library. Acts are found by themselves and checked by `acts.ts` (names, limits, only `transform`, `opacity` and `filter`, plain-text words); a wrong act is left out with a warning and never stops the build. The robot's picture is `robot.svg`, whose named groups (`data-part="head"` and so on) are the parts. The rules for when she appears are in `schedule.ts`: never for people who ask for less motion, never on sign-in, account and review pages, never while someone is typing or the tab is hidden, and never when the robot switch in the footer is off (kept in this browser only). She comes within a second of the home page loading, about 8 to 15 seconds after other pages, and straight away when the footer switch is turned on. The gallery is at `/mascot`, and `?mascot=<act id>` plays an act on the dev server. To add an act, read the docs page "Add a mascot act" (`src/content/team/how-to/add-a-mascot-act.md`, not yet published, so it has no link).

**The front page** (`src/routes/(public)/+page.svelte`) is a grid of tiles with three columns, like a newspaper. The hero (`src/lib/components/home/Hero.svelte`) takes two columns and two rows, the news runs down the third column, and below them are the Ninjas, Mentors and Register cards and a wide About tile that shows the welcome message. The hero is light by day and dark at night. Its headline and a small code window type themselves out, and the eight belts light up one after another and start again; the window and the drifting symbols are decoration, hidden from screen readers, and all of it is plain CSS that stops for people who asked for less movement. Every tile is a `Tile` (`src/lib/components/home/Tile.svelte`) that says how much room it takes, so another row is just more tiles. On a phone the tiles stack in the order they are written, and on a tablet there are two columns. The news comes from `src/content/news.md`: a list of items, each with a quoted `date` and one line of `text`, newest shown first (five at most). A mentor adds an item through git and the webmaster approves it by merging, like any content, and a wrong item is reported and left out, never stopping the build. Keep news kind and general, with no names or photos of ninjas. The Ninjas and Mentors cards go to `/signin` for now, and Register goes to `/register`, a holding page until registration opens. The data protection story that used to be the welcome text is the page `/our-approach` (`src/content/home/our-approach-to-data.md`). The motion is CSS only: the headline types out, the belts pop in, and the tiles rise into place one after another (tiles below the screen wait until they scroll into view). All of it is switched off for people who asked their computer for less movement, and without JavaScript everything just shows.

- **Links:** `resolve()` takes the route name with its group, for example `resolve('/(public)/courses')`. The editor suggests the right names. A member page's own `load` and form actions still check `locals.user`, because they run alongside the layout's check, and a form can be sent without opening the page first.

**The footer** (`src/lib/components/Footer.svelte`) has Privacy, Site information and About on the left, `© year CarrickDojo` (a link home) in the middle, and the theme button and the build on the right. The build shows the short commit and links to it on GitHub (a build on a laptop has no commit, so no link). The Privacy and About icons show only while those pages are published, because a link to an unpublished page would stop the build. The layout works that out.

**The theme button** switches between the day and night themes. The choice is kept in the browser under the name `theme`, and a small script in `src/app.html` applies it before the page is drawn. With nothing saved, the site follows the computer's setting. The code is in `src/lib/theme.ts`.

## Related pages

- [Branches and deploys](/team/how-it-works/branches-and-deploys)
- [Content in Markdown](/team/how-it-works/content-in-markdown)
- [Sign-in and privacy](/team/how-it-works/sign-in-and-privacy)
