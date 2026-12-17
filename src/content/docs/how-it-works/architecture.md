---
title: Architecture overview
description: The big picture, which parts of the system do what, and where the code lives.
order: 1
level: beginner
volatility: medium
status: needs-review
published: true
assisted: true
tags: [content, wordpress]
icon: '🏗️'
created: '2026-11-29'
updated: '2026-12-17'
revisions: 20
---

The club site has two parts that work together.

| Part              | What it is                                                          | Where it lives                           |
| ----------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| **The club site** | The SvelteKit website you are reading, running on Vercel            | `carrickdojo/carrickdojo-club` on GitHub |
| **The database**  | Neon Postgres in the EU (Frankfurt). It holds email accounts, if on | Neon                                     |

WordPress and its polls plugin are **no longer used** by the site. Polls, session codes and the projector screen were removed on 16 December 2026.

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

**Sionna the robot** is a small animation system in `src/lib/mascot/`, mounted once in `src/routes/+layout.svelte` so that it works on every page. `Stage.svelte` makes the robot run in along the top edge of the footer from the left or right, stop in the middle, do an **act**, and run away. An act is one file in `src/lib/mascot/characters/robot/acts/`: a plain description of steps (which part of the robot, which keyframes, how long) that the stage plays with the browser's own animation tool, so there is no animation library. Acts are found by themselves and checked by `acts.ts` (names, limits, only `transform`, `opacity` and `filter`, plain-text words); a wrong act is left out with a warning and never stops the build. The robot's picture is `robot.svg`, whose named groups (`data-part="head"` and so on) are the parts. The rules for when she appears are in `schedule.ts`: never for people who ask for less motion, never on sign-in, account and review pages, never while someone is typing or the tab is hidden, and never when the robot switch in the footer is off (kept in this browser only). She comes within a second of the home page loading, about 8 to 15 seconds after other pages, and straight away when the footer switch is turned on. The gallery is at `/mascot`, and `?mascot=<act id>` plays an act on the dev server. To add an act, read the docs page "Add a mascot act" (`src/content/docs/how-to/add-a-mascot-act.md`, not yet published, so it has no link).

**The front page** (`src/routes/(public)/+page.svelte`) is a grid of tiles with three columns, like a newspaper. The hero (`src/lib/components/home/Hero.svelte`) takes two columns and two rows, the news runs down the third column, and below them are the Ninjas, Mentors and Register cards and a wide About tile that shows the welcome message. Every tile is a `Tile` (`src/lib/components/home/Tile.svelte`) that says how much room it takes, so another row is just more tiles. On a phone the tiles stack in the order they are written, and on a tablet there are two columns. The news comes from `src/content/news.md`: a list of items, each with a quoted `date` and one line of `text`, newest shown first (five at most). A mentor adds an item through git and the webmaster approves it by merging, like any content, and a wrong item is reported and left out, never stopping the build. Keep news kind and general, with no names or photos of ninjas. The Ninjas and Mentors cards go to `/signin` for now, and Register goes to `/register`, a holding page until registration opens. The data protection story that used to be the welcome text is the page `/our-approach` (`src/content/home/our-approach-to-data.md`). The motion is CSS only: the headline types out, the belts pop in, and the tiles rise into place one after another (tiles below the screen wait until they scroll into view). All of it is switched off for people who asked their computer for less movement, and without JavaScript everything just shows.

- **Links:** `resolve()` takes the route name with its group, for example `resolve('/(public)/courses')`. The editor suggests the right names. A member page's own `load` and form actions still check `locals.user`, because they run alongside the layout's check, and a form can be sent without opening the page first.

**The footer** (`src/lib/components/Footer.svelte`) has Privacy, Site information and About on the left, `© year CarrickDojo` (a link home) in the middle, and the theme button and the build on the right. The build shows the short commit and links to it on GitHub (a build on a laptop has no commit, so no link). The Privacy and About icons show only while those pages are published, because a link to an unpublished page would stop the build. The layout works that out.

**The theme button** switches between the day and night themes. The choice is kept in the browser under the name `theme`, and a small script in `src/app.html` applies it before the page is drawn. With nothing saved, the site follows the computer's setting. The code is in `src/lib/theme.ts`.

## Related pages

- [Branches and deploys](/docs/how-it-works/branches-and-deploys)
- [Content in Markdown](/docs/how-it-works/content-in-markdown)
- [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy)
