---
title: Sign-in and privacy
description: How ninjas and mentors sign in with a code, and the privacy rules the site follows.
order: 6
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [standards/privacy-for-kids, how-it-works/polls]
tags: [sign-in, privacy]
icon: '🔑'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 14
---

The club site is for children, so we collect as little as possible. There are no accounts. A ninja signs in with a **code on a slip of paper**, valid for one session.

Email accounts are being built but are switched off on the live site. They are described on the page "Accounts and email sign-in", which is not published yet.

## Codes

Codes are made in WordPress, on the **Polls** admin page, for one date. They work only on that day and are deleted the day after.

| Kind       | Who has it                  | What it does                       |
| ---------- | --------------------------- | ---------------------------------- |
| **Member** | Ninjas and mentors          | Vote in the session's polls        |
| **Mentor** | A mentor's laptop (up to 3) | See live totals on the screen page |
| **Screen** | The projector (one)         | Shows the projector screen         |

Member codes look like `RED-TIGER`. Mentor and screen codes have four words. Codes are not case-sensitive.

## Signing in

1. The ninja opens `/signin` and types the code.
2. The site asks the plugin to check it for **today's** session.
3. If it is right, the plugin returns a **token** and the kind of code.
4. The site stores the token in a cookie called `dojo_signin`.
5. Members go to `/polls`. Mentor and screen codes go to `/screen/polls`.

If the code is wrong, the page shows the plugin's message. After too many wrong codes the plugin makes people wait a minute.

## The cookie

- **HttpOnly:** page scripts cannot read it.
- **10-minute idle timeout:** every visit restarts the timer. Club laptops are shared, so an unattended sign-in ends by itself.
- **Secure** on the live site (not in local development).
- The sign-in also ends when the session ends.

The **I'm finished** button signs out straight away.

## Cache rules

`src/hooks.server.ts` sends `Cache-Control: private, no-store` for any signed-in request and for `/polls` and `/signin`. This stops a browser or proxy keeping one child's page and showing it to another.

## Privacy rules

- A vote carries no code and no sign-in details.
- The site never logs a code or an answer. Error logs say only that something failed.
- While a poll is open, only totals are shown.
- Codes, sign-ins and session data are deleted the day after the session.
- The polling secret only ever lives on the server.

If you change anything that touches sign-in, votes or logs, check it against this list first.

## If sign-in fails

See [Troubleshooting](/docs/reference/troubleshooting). The most common cause is that nobody has made codes for that date in WordPress.
