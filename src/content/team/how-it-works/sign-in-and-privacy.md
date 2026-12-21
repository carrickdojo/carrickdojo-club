---
title: Sign-in and privacy
description: How sign-in works now that the codes are gone, and the privacy rules the site follows.
order: 6
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/standards/privacy-for-kids, team/how-it-works/branches-and-deploys]
tags: [sign-in, privacy]
icon: '🔑'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 24
---

The club site is for children, so we collect as little as possible.

**The live site has no sign-in at the moment.** The old way, a code on a slip of paper, has been removed, along with the polls and the projector screen that used it. Email accounts are built but switched off on the live site, until the Safeguarding Officer has agreed. They are described on the page "Accounts and email sign-in", which is not published yet.

## What the site keeps

Nothing about visitors who don't make an account. With accounts switched on, the site keeps a name, an email address, a scrambled (hashed) password and a sign-in cookie, in our Neon database in the EU.

## Cache rules

`src/hooks.server.ts` sends `Cache-Control: private, no-store` for any signed-in request, for the account pages (everything in `(member)`, sign-in, forgot-password, reset-password `/api/session`) and for `/api/auth`. This stops a browser or proxy keeping one person's page and showing it to another.

## Privacy rules

- `/api/session` gives the header and sidebar the signed-in member's nickname, avatar, belt, settings and what the sidebar shows (which entries, open or closed, any waiting deletion), and nothing else (no real name, no email). It needs the sign-in cookie and is never cached.
- Deleting an account is a request that waits 28 days, kept in the `account_deletion` table (who and when, nothing else). After that the account and its profile, projects (and the shares of them), roles, belts, achievements and sign-ins are deleted by script. **Clear saved settings** on the account page forgets the theme and sidebar choices in the browser.
- The browser keeps one small note in `localStorage`, `member-hint` (`1` when it was signed in last time). It is never sent to the site; it only lets the page hold the sidebar's place while the site is asked, so nothing jumps. It is removed when the site says nobody is signed in.
- Besides `better-auth.session_token`, the sign-in system keeps a second cookie, `better-auth.session_data`, for 5 minutes. It is scrambled (encrypted), `HttpOnly` and holds the sign-in check, so most requests don't ask the database who this is. Signing out clears it. A sign-in ended elsewhere (sign out everywhere, a password reset) can still work in a browser that has the cookie for up to 5 minutes.
- A member's look (colour scheme, changed colours and corner size) is saved on their profile and holds nothing personal. A copy is kept in the browser's own storage as `look` and is never sent anywhere. It is removed when the site says nobody is signed in, and by **Clear saved settings**.
- The sidebar remembers whether it is open in a small cookie called `sidebar_state`. It holds only `true` or `false`, lasts 7 days, and is set only when a signed-in member opens or closes the sidebar.
- The theme button remembers day or night in the browser's own storage, under the name `theme`. It holds only `day` or `night`, stays on that browser, and is never sent to the site.
- The site never logs a name, email address, password or sign-in cookie. Error logs say only that something failed and, for the database, the error codes (such as `ETIMEDOUT`), never an address or a connection string.
- A password reset gives the same answer whether or not an email has an account. The link is single-use and lasts one hour, and the reset email holds no personal details beyond the address it goes to. Resetting signs out every device.
- A wrong email and a wrong password give the same message, so a stranger can't tell which accounts exist.
- Passwords are only ever stored as a hash.
- The database address and the sign-in secret only live on the server, in `src/lib/server/` and in `.env.local` or Vercel's settings.
- Pages for a signed-in person are never cached.

If you change anything that touches sign-in or logs, check it against this list first.

## If something fails

See [Troubleshooting](/team/reference/troubleshooting).
