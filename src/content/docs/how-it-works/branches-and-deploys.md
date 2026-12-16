---
title: Branches and deploys
description: How a change gets from your laptop to the live site.
order: 2
level: beginner
volatility: high
status: needs-review
published: true
assisted: true
tags: [deploys, tooling]
icon: '🚀'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 17
---

## The branches

| Branch | Purpose                                                          |
| ------ | ---------------------------------------------------------------- |
| `dev`  | Where all work happens                                           |
| `main` | The live site. Only merge here when `dev` builds cleanly         |
| `prod` | The live site. Made automatically from `main` by a GitHub Action |

The Action is in `.github/workflows/main.yml`. Every push to `main` makes a "Recommit" onto `prod`, and Vercel builds `prod`. The Action makes the commit itself because Vercel limits a project to commits from one account, and our mentors commit from different accounts. You never commit to `prod` yourself.

A second Action, `.github/workflows/gitleaks.yml`, runs on pushes to `dev` and `main` and on pull requests. It scans for secrets such as passwords and keys. See [Secrets scanning](/docs/standards/secrets-scanning).

## Making a change

1. Work on `dev`. Keep `npm run dev` running and check your change as you go.
2. Before merging to `main`, run these in the project folder:
   - `npm run check` type-checks the project
   - `npm run lint` checks formatting and code rules
   - `npm run build` makes sure a production build passes

   `npm run verify` does the dates, `check`, `lint` and `build` in one go.

3. Merge `dev` into `main`.
4. Vercel builds the site and puts it live.

## Why the build matters

The build checks the content files. If a poll or the session schedule has a mistake, **the build stops** and the live site stays as it was. See [Content in Markdown](/docs/how-it-works/content-in-markdown).

A production build is stricter than `npm run dev`. For example, a poll dated on a day with no session passes in dev but fails the build.

## Environment variables

| Variable              | What it does                                                            | Default                            |
| --------------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| `CMS_URL`             | Base URL of the WordPress JSON API, without a trailing slash            | `https://cms.carrickdojo.com/json` |
| `DOJO_POLLING_SECRET` | The polling secret. Must match the one on the Polls page in WordPress   | none                               |
| `DATABASE_URL`        | Neon database address (direct). Used to make the account tables         | none                               |
| `DATABASE_URL_POOLED` | Neon database address (pooled). The site uses it when it is set         | none                               |
| `BETTER_AUTH_SECRET`  | Signs sign-in cookies. At least 32 random characters                    | none                               |
| `BETTER_AUTH_URL`     | The site's address, without a trailing slash. Needed on a deployed site | none                               |
| `ACCOUNTS_ENABLED`    | `true` opens email accounts on a deployed site                          | off                                |

`DOJO_POLLING_SECRET` has no default. Without it, sign-in refuses to run, but the build still passes. On Vercel, set it for both **Production** and **Preview**.

The last five are for email accounts and have no default: without them accounts stay off, and the build still passes. See the page "Accounts and email sign-in", which is not published yet.

Variables are defined in `src/env.ts` and read with `$app/env/private`. After changing that file, run `npx svelte-kit sync` or restart `npm run dev`.

## Domains

`carrickdojo.com` and `www` are proxied through Cloudflare. `club.` and `cms.` are DNS only.
