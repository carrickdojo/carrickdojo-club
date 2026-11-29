---
title: Branches and deploys
description: How a change gets from your laptop to the live site.
order: 2
level: beginner
volatility: high
status: needs-review
tags: [deploys, tooling]
icon: '🚀'
created: '2026-11-29'
updated: '2026-11-29'
---

## The branches

| Branch | Purpose                                                  |
| ------ | -------------------------------------------------------- |
| `dev`  | Where all work happens                                   |
| `main` | The live site. Only merge here when `dev` builds cleanly |
| `prod` | A copy of `main`, made automatically by a GitHub Action  |

The Action is in `.github/workflows/main.yml`. Every push to `main` makes a "Recommit" onto `prod`. You never commit to `prod` yourself.

## Making a change

1. Work on `dev`. Keep `npm run dev` running and check your change as you go.
2. Before merging to `main`, run these in the project folder:
   - `npm run check` type-checks the project
   - `npm run lint` checks formatting and code rules
   - `npm run build` makes sure a production build passes
3. Merge `dev` into `main`.
4. Vercel builds the site and puts it live.

## Why the build matters

The build checks the content files. If a poll or the session schedule has a mistake, **the build stops** and the live site stays as it was. See [Content in Markdown](/docs/how-it-works/content-in-markdown).

A production build is stricter than `npm run dev`. For example, a poll dated on a day with no session passes in dev but fails the build.

## Environment variables

| Variable              | What it does                                                          | Default                            |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------- |
| `CMS_URL`             | Base URL of the WordPress JSON API, without a trailing slash          | `https://cms.carrickdojo.com/json` |
| `DOJO_POLLING_SECRET` | The polling secret. Must match the one on the Polls page in WordPress | none                               |

`DOJO_POLLING_SECRET` has no default. Without it, sign-in refuses to run, but the build still passes. On Vercel, set it for both **Production** and **Preview**.

Variables are defined in `src/env.ts` and read with `$app/env/private`. After changing that file, run `npx svelte-kit sync` or restart `npm run dev`.

## Dates on docs pages

The build asks git when each docs page was created and last changed. Vercel normally downloads only the last few commits, so the build fetches the rest of the history first. The repository is public, so this needs no password. If that ever fails, setting `VERCEL_DEEP_CLONE` to `true` in the Vercel project's environment variables does the same job. If the history still isn't complete, pages show no date rather than a wrong one, and the build prints a warning.

## Domains

`carrickdojo.com` and `www` are proxied through Cloudflare. `club.` and `cms.` are DNS only.
