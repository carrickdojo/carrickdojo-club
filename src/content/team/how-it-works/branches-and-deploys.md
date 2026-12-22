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
updated: '2026-12-22'
revisions: 27
---

## The branches

| Branch | Purpose                                                          |
| ------ | ---------------------------------------------------------------- |
| `dev`  | Where all work happens                                           |
| `main` | The live site. Only merge here when `dev` builds cleanly         |
| `prod` | The live site. Made automatically from `main` by a GitHub Action |

The Action is in `.github/workflows/main.yml`. Every push to `main` makes a "Recommit" onto `prod`, and Vercel builds `prod`. The Action makes the commit itself because Vercel limits a project to commits from one account, and our mentors commit from different accounts. You never commit to `prod` yourself.

A second Action, `.github/workflows/gitleaks.yml`, runs on pushes to `dev` and `main` and on pull requests. It scans for secrets such as passwords and keys. See [Secrets scanning](/team/standards/secrets-scanning).

## Making a change

1. Work on `dev`. Keep `pnpm run dev` running and check your change as you go.
2. Before merging to `main`, run these in the project folder:
   - `pnpm run check` type-checks the project
   - `pnpm run lint` checks formatting and code rules
   - `pnpm run build` makes sure a production build passes

   `pnpm run verify` does the dates, `check`, `lint` and `build` in one go.

3. Merge `dev` into `main`.
4. Vercel builds the site and puts it live.

## Why the build matters

The build checks the content files. If a page has a mistake in its front matter, **the build stops** and the live site stays as it was. See [Content in Markdown](/team/how-it-works/content-in-markdown).

A production build is stricter than `pnpm run dev`. For example, a published page that links to an unpublished page passes in dev but fails the build.

## Environment variables

| Variable               | What it does                                                            | Default   |
| ---------------------- | ----------------------------------------------------------------------- | --------- |
| `DATABASE_URL`         | Neon database address (direct). Used to make the account tables         | none      |
| `DATABASE_URL_POOLED`  | Neon database address (pooled). The site uses it when it is set         | none      |
| `BETTER_AUTH_SECRET`   | Signs sign-in cookies. At least 32 random characters                    | none      |
| `BETTER_AUTH_URL`      | The site's address, without a trailing slash. Needed on a deployed site | none      |
| `ACCOUNTS_ENABLED`     | `true` opens email accounts on a deployed site                          | off       |
| `RESEND_API_KEY`       | Key for sending email through Resend. Without it no email is sent       | none      |
| `EMAIL_FROM`           | Who email comes from. The domain must be verified in Resend             | see below |
| `GITHUB_CONTENT_TOKEN` | GitHub token for the Publish screen. Never commit it                    | none      |
| `R2_ENDPOINT`          | Cloudflare R2 address (EU) for the picture library, no slash at the end | none      |
| `R2_BUCKET`            | The R2 bucket that holds the pictures, `carrickdojo-images`             | none      |
| `R2_SOUNDS_BUCKET`     | The R2 bucket that holds the sound library, `carrickdojo-sounds`        | none      |
| `R2_ACCESS_KEY_ID`     | Key ID of an R2 token for the buckets (Object Read & Write)             | none      |
| `R2_SECRET_ACCESS_KEY` | The secret of that token. Never commit it                               | none      |

These variables are for email accounts and have no default: without them accounts stay off, and the build still passes. On Vercel, set them for **Production** and **Preview** only when the Safeguarding Officer has agreed that accounts can open. See the page "Accounts and email sign-in", which is not published yet.

`GITHUB_CONTENT_TOKEN` is only for the **Publish** screen (`/publish`), which publishes the ticked pages together in one commit. Make it as a GitHub fine-grained token for the `carrickdojo-club` repository only, with **Contents: read and write** and nothing else, and set it in Vercel for **Production only** (not Preview) and in `.env.local` if you want to publish from a laptop (a laptop cannot publish: it needs the live site's commit). Without it the Publish tab shows the preview and no button, and everything else works. If the main branch is protected so that only pull requests may change it, GitHub refuses the commit and the tab says so: the token's owner must then be allowed to bypass that rule. A token can't be limited to a folder or a branch, so keep **Workflows** and every other permission off, and see the accounts page for how the site limits what it writes. The token expires on the date chosen when it was made, so note that date and make a new one in time.

The four `R2_` variables are only for mentors uploading pictures (see Members' projects, Pictures): without any of them the Pictures page says uploads are not set up, and everything else works. Put them in `.env.local` and in Vercel's settings, and mark the secret as sensitive.

Variables are defined in `src/env.ts` and read with `$app/env/private`. After changing that file, run `pnpm exec svelte-kit sync` or restart `pnpm run dev`.

## Domains

`carrickdojo.com` and `www` are proxied through Cloudflare. `club.` and `cms.` are DNS only.
