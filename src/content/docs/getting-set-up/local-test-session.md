---
title: Testing polls at home
description: How to run a test session on your own computer when there is no real session.
order: 2
level: intermediate
volatility: medium
status: deprecated
published: true
assisted: true
related: [how-it-works/sessions, how-to/run-a-session]
tags: [testing, polls, sessions, sign-in]
icon: '🧪'
created: '2026-11-29'
updated: '2026-12-17'
revisions: 16
---

:::warning[This page is out of date]
Testing polls at home no longer applies: polls and session codes were removed on 16 December 2026. This page is kept for the record.
:::

Polls only work during a session, and sign-in codes only work on their own day. To test on a day with no club session, you need two things: the site must treat today as a session, and WordPress must have codes for today.

## 1. The site: nothing to do

When you run `pnpm run dev`, **every date counts as a full-day session**. A production build uses the real schedule. See [Sessions](/docs/how-it-works/sessions).

## 2. A poll dated today

Open a poll file in `src/content/polls/` and set its `session` to today's date, quoted:

```md
session: '2026-11-29'
```

If it has `opens` or `closes`, remove them or set them to today.

**Never commit a test date.** The build only accepts real session days, so a test date stops the build. Put the real date back before you commit.

## 3. Codes for today

Codes are made in WordPress, not in the site.

1. Log in to cms.carrickdojo.com and open the **Polls** page.
2. Under **Generate session codes**, leave the date as today, set 30 member codes and 3 mentor codes, and click **Generate codes**.
3. Use **Print codes** to see them.

A mentor code also makes a screen code. You can only generate codes for today or a later date. Codes can be replaced until someone has signed in with one.

## 4. Try it

Open http://localhost:5173/signin and sign in:

- A **member** code goes to `/polls`.
- A **mentor** or **screen** code goes to `/screen/polls`.

## If sign-in fails

| Message                                   | Cause                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| That code isn't valid for today's session | WordPress has no codes for today, or the code was mistyped             |
| Codes only work on the day of the session | The code is for a different date                                       |
| Polls are not set up yet                  | `DOJO_POLLING_SECRET` is missing or doesn't match                      |
| There's no session today                  | You are on a production build on a non-session day, not `pnpm run dev` |

The first one is the most common. Check the **Sessions** table on the Polls page to see which dates have codes.

## After testing

- Put the real `session` date back in any poll file you changed.
- Leave other dates' codes alone. Delete test codes with **Delete codes** on the Polls page, which works only until a code has been used. Codes are deleted automatically the day after the session anyway.
