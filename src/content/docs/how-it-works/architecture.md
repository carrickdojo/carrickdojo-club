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
updated: '2026-12-16'
revisions: 16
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
3. Pages that need to know who you are (`/account`) ask the database, through server code in `src/lib/server/`. That code can never be sent to the browser, and it is where the database address and the sign-in secret are used.

## What lives where

| What                                        | Stored in             | For how long                 |
| ------------------------------------------- | --------------------- | ---------------------------- |
| Docs, safeguarding, charter, poll questions | Markdown files in git | Permanently                  |
| Email accounts (when switched on)           | Neon Postgres         | Until the account is deleted |

Pages are in git, so every change is reviewed, tested at build time and has a history.

## The code

| Folder                | Contents                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`         | Pages: home, `/docs`, `/courses`, `/safeguarding`, `/charter`, `/account`                                                              |
| `src/lib/server/`     | Server-only code: the sign-in system (Better Auth), the database, helpers                                                              |
| `src/lib/components/` | Shared components such as the header and icons                                                                                         |
| `src/content/`        | Markdown content: docs, courses, safeguarding, home, charter, polls and the session schedule (the last two are not used at the moment) |
| `src/hooks.server.ts` | Runs on every request: finds who is signed in, sets cache headers                                                                      |
| `src/env.ts`          | The environment variables the site understands                                                                                         |
| `scripts/`            | Helpers that run with pnpm: docs dates, content checks, the build check, the database tables                                           |
| `scripts/hooks/`      | The optional pre-commit check for secrets                                                                                              |
| `.github/workflows/`  | GitHub Actions: copy `main` to `prod`, and scan for secrets                                                                            |
| `.gitleaks.toml`      | The settings for the secrets scan                                                                                                      |

## Related pages

- [Branches and deploys](/docs/how-it-works/branches-and-deploys)
- [Content in Markdown](/docs/how-it-works/content-in-markdown)
- [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy)
