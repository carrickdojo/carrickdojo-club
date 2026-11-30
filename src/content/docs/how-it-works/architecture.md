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
updated: '2026-11-30'
revisions: 15
---

The club site has three parts that work together.

| Part                 | What it is                                               | Where it lives                                      |
| -------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| **The club site**    | The SvelteKit website you are reading                    | `carrickdojo/carrickdojo-club` on GitHub            |
| **The CMS**          | WordPress, with a JSON API under `/json`                 | cms.carrickdojo.com                                 |
| **The polls plugin** | A WordPress plugin that stores codes, sign-ins and votes | `carrickdojo/carrickdojo-headless-wordpress-plugin` |

## How a request flows

1. A ninja's browser asks the club site for a page.
2. The club site (running on Vercel) asks the polls plugin for what it needs, such as "who is this token?" or "record this vote".
3. The plugin answers, and the club site builds the page.

The browser **never** talks to WordPress directly. Every call goes through server code in `src/lib/server/`, which can never be sent to the browser. That is where the polling secret (`DOJO_POLLING_SECRET`) is used.

## What lives where

| What                                   | Stored in             | For how long                          |
| -------------------------------------- | --------------------- | ------------------------------------- |
| Docs, session schedule, poll questions | Markdown files in git | Permanently                           |
| Session codes and sign-ins             | WordPress             | Until the day after the session       |
| Votes and results                      | WordPress             | See [Polls](/docs/how-it-works/polls) |

Questions and the schedule are in git, so every change is reviewed, tested at build time and has a history.

## The code

| Folder                | Contents                                                                                |
| --------------------- | --------------------------------------------------------------------------------------- |
| `src/routes/`         | Pages: home, `/docs`, `/safeguarding`, `/charter`, `/signin`, `/polls`, `/screen/polls` |
| `src/lib/server/`     | Server-only code: the plugin client, sessions, poll files, CMS client                   |
| `src/lib/components/` | Shared components such as `PollResults` and `CountdownRing`                             |
| `src/content/`        | Markdown content: docs, safeguarding, home, charter, polls and the session schedule     |
| `src/hooks.server.ts` | Runs on every request: reads the sign-in cookie, sets cache headers                     |
| `src/env.ts`          | The environment variables the site understands                                          |
| `scripts/`            | Helpers that run with npm: docs dates, content checks, the build check                  |
| `scripts/hooks/`      | The optional pre-commit check for secrets                                               |
| `.github/workflows/`  | GitHub Actions: copy `main` to `prod`, and scan for secrets                             |
| `.gitleaks.toml`      | The settings for the secrets scan                                                       |

## Related pages

- [Branches and deploys](/docs/how-it-works/branches-and-deploys)
- [Content in Markdown](/docs/how-it-works/content-in-markdown)
- [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy)
