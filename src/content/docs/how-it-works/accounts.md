---
title: Accounts and email sign-in
description: How email accounts work, how to try them on your laptop, and why they are off on the live site.
order: 7
level: intermediate
volatility: high
status: needs-review
published: false
assisted: true
related:
  [how-it-works/sign-in-and-privacy, how-it-works/branches-and-deploys, standards/privacy-for-kids]
tags: [sign-in, privacy]
icon: '🔐'
created: '2026-12-16'
updated: '2026-12-16'
revisions: 1
---

This page is about **email accounts**, a new way to sign in. The code from a slip of paper (see [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy)) is unchanged and still how ninjas vote in polls.

Email accounts are a first step. A person can sign up with a name, an email and a password, sign in and sign out. There are no roles yet, no consent step and no emails sent. **They are switched off on the live site** until the Safeguarding Officer has reviewed them.

## How it works

- The sign-in system is [Better Auth](https://www.better-auth.com), which runs inside our own site. No other company sees the accounts.
- Accounts are stored in our **Neon** Postgres database, in the EU (Frankfurt). The tables are `user`, `session`, `account` and `verification`.
- Passwords are stored as a **hash**, never as the password itself.
- After signing in, the browser keeps a cookie called `better-auth.session_token`. It is `HttpOnly`, so page scripts can't read it.
- Pages for a signed-in person are sent with `Cache-Control: private, no-store`, like the other personal pages.

## The pages

| Address           | What it does                                                      |
| ----------------- | ----------------------------------------------------------------- |
| `/account/signup` | Make an account: name, email and a password (8 to 128 characters) |
| `/account/signin` | Sign in with an email and password                                |
| `/account`        | Shows who is signed in, with a sign-out button                    |
| `/api/auth/...`   | Better Auth's own address, used by the pages above                |

`/signin` is a different page: it is where ninjas type the code from their slip.

When someone signs in with a wrong password, or an email that has no account, they see the **same message**, so a stranger can't tell which accounts exist.

## Where the code is

| File                            | What it does                                                          |
| ------------------------------- | --------------------------------------------------------------------- |
| `src/lib/server/auth-config.ts` | The Better Auth settings. Shared by the site and the migration script |
| `src/lib/server/auth.ts`        | Builds Better Auth for the site, and `accountsReady()`                |
| `src/lib/server/db.ts`          | The connection to Neon                                                |
| `src/hooks.server.ts`           | Finds who is signed in, and hands `/api/auth/...` to Better Auth      |
| `src/routes/account/`           | The three pages                                                       |
| `scripts/auth-migrate.mjs`      | Makes the database tables                                             |

## Try it on your laptop

1. Make a Neon project and copy its **direct** and **pooled** connection addresses. Put them in `.env.local`, which git ignores. Never commit them.
2. Add a secret to `.env.local`: `BETTER_AUTH_SECRET`, at least 32 random characters. Make one with `openssl rand -hex 32`.
3. Make the tables, from the project folder: `pnpm run auth:migrate`. It is safe to run again, because it only makes what is missing. It needs Node 22.18 or newer.
4. Start the site with `pnpm run dev` and open `/account/signup`.

On a laptop, accounts switch on by themselves when `DATABASE_URL` and `BETTER_AUTH_SECRET` are set. Without them the account pages show "not found" and the rest of the site works as before.

## Switching accounts on for a deployed site

On the live site accounts are **off** unless you set all of these in Vercel: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (for example `https://club.carrickdojo.com`) and `ACCOUNTS_ENABLED=true`. Without them `/account/...` and `/api/auth/...` give "not found", so accounts can't open by accident. The full list is in [Branches and deploys](/docs/how-it-works/branches-and-deploys). Don't switch them on for the live site until the Safeguarding Officer has agreed.

## Not done yet

- **Email is not checked.** Anyone can sign up with any address, because we send no email yet. Verification and password reset come with Resend.
- **No roles or consent.** Ninja, guardian, mentor and the rest, and how consent is kept, are the next step.
- **No accounts without an email,** for young ninjas. This is still to be decided.
- **Rate limiting** (stopping many wrong passwords) is on, but it counts in memory on each server. Before accounts go live, move it into the database.
- **Sign-up is open** to anyone who finds the page. Before it goes live it needs a way to limit who can sign up.

## If something goes wrong

| What you see                                  | What it means                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| `/account/signup` says not found              | `DATABASE_URL` or `BETTER_AUTH_SECRET` is missing in `.env.local`                     |
| "Sorry, signing up is not working right now." | The tables are missing (run `pnpm run auth:migrate`) or the database can't be reached |
| `Auth migrate: DATABASE_URL is not set`       | `.env.local` is missing or has no `DATABASE_URL`                                      |
