---
title: Add a poll
description: Step by step, how to add a questionnaire for a session.
order: 1
level: beginner
volatility: medium
status: deprecated
published: true
assisted: true
related: [how-it-works/polls, how-it-works/sessions]
tags: [polls, content]
icon: '➕'
created: '2026-11-29'
updated: '2026-12-17'
revisions: 16
---

:::warning[This page is out of date]
Polls were removed from the site on 16 December 2026, so a poll file added now does nothing. This page is kept for the record, in case polls come back.
:::

For what each setting means, see [Polls](/docs/how-it-works/polls). This page is the checklist.

## Steps

1. **Pick a session date.** It must be a real session day in `src/content/sessions.md`, such as a Tuesday outside the breaks.
2. **Create a file** in `src/content/polls/`. The file name becomes the page address, so use lowercase letters, numbers and hyphens, for example `club-name.md`.
3. **Write the front matter:**

   ```md
   ---
   title: Pick our club name
   session: '2026-12-01'
   polls:
     - id: club-name-yes-no
       type: yes-no
       text: Should we change our club name?
     - id: club-name-choice
       type: choice
       text: Which name do you like best?
       options:
         - Option one
         - Option two
   ---

   A sentence or two to explain the poll.
   ```

4. **Give every poll a unique `id`** across all poll files. Use lowercase letters, numbers and hyphens, with at least one letter.
5. **Save and look at it.** With `pnpm run dev` running, open `/polls/club-name`.
6. **Run the checks:** `pnpm run check` and `pnpm run lint`.
7. **Run `pnpm run build`.** It makes sure the poll passes the build's checks.
8. **Add a changelog entry** in `src/content/docs/reference/changelog.md`.

## Opening times

Without `opens` and `closes`, a poll opens 30 minutes before the session and closes 10 minutes before it ends. To set your own, add quoted Irish times:

```md
opens: '2026-12-01 18:30'
closes: '2026-12-01 19:50'
```

## Rules to remember

- Write questions a young child can understand.
- Never change a poll's `id` after votes are in.
- Don't ask for names or anything personal. Votes are anonymous.
- Quote the date and times.

## If the build fails

The message names the file and the mistake. See [Troubleshooting](/docs/reference/troubleshooting).
