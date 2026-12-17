---
title: Sessions
description: How the site knows when a club session is on, and how to change the schedule.
order: 4
level: beginner
volatility: medium
status: deprecated
published: true
assisted: true
related: [how-it-works/polls, getting-set-up/local-test-session]
tags: [sessions, content]
icon: '📅'
created: '2026-11-29'
updated: '2026-12-17'
revisions: 16
---

:::warning[This page is out of date]
The session schedule no longer does anything: the code that read it, and the session codes that used it, were removed on 16 December 2026. The file `src/content/sessions.md` is kept in case sessions come back.
:::

A **session** is one club evening. Its ID is its date, such as `2026-12-01`. Polls belong to a session, and so do sign-in codes.

## The schedule

The schedule is in `src/content/sessions.md`:

```md
---
title: Session times
day: Tuesday
start: '19:00'
end: '20:00'
message: We meet every Tuesday from 19:00 to 20:00, except during breaks.
breaks:
  - name: Christmas
    from: '2026-12-22'
    to: '2027-01-05'
---
```

| Setting   | Meaning                                              |
| --------- | ---------------------------------------------------- |
| `day`     | The day of the week, spelled out, such as `Tuesday`  |
| `start`   | Start time, quoted, Irish time                       |
| `end`     | End time, quoted, must be after `start`              |
| `message` | Text for the site to show about the schedule         |
| `breaks`  | Dates with no session. `from` and `to` are inclusive |

To add a break, add another entry to `breaks` with a name and quoted `from` and `to` dates. Times are Irish time, and the site allows for summer time automatically.

## How the site decides

`src/lib/server/sessions.ts` reads the file and checks it when the site is built. For a date it says either "this is a session" with its start and end, or "no session" because it is the wrong day or during a break.

## Poll opening times

A questionnaire without `opens` and `closes` uses defaults:

- It **opens** 30 minutes before the session starts.
- It **closes** 10 minutes before the session ends.

You can set your own `opens` and `closes` as quoted Irish times, such as `'2026-12-01 18:30'`. See [Polls](/docs/how-it-works/polls).

## Testing at home

When you run `pnpm run dev`, **every date counts as a full-day session**, so the team can test any day. A production build uses the real schedule. Because of that, a poll with a date that isn't a session day passes in dev but stops the build.

Sign-in codes are separate. They are made in WordPress for one date. See [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy).

## Not supported yet

One-off sessions, cancelled sessions and sessions with changed times. For now, change the weekly schedule or the breaks.
