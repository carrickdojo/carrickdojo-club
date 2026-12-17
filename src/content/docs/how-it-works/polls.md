---
title: Polls
description: How questionnaires and polls are written, how voting works, and how results are shown.
order: 5
level: intermediate
volatility: medium
status: deprecated
published: true
assisted: true
related:
  [
    how-it-works/sessions,
    how-it-works/sign-in-and-privacy,
    how-it-works/projector-screen,
    how-to/add-a-poll
  ]
tags: [polls, content]
icon: '🗳️'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 14
---

:::warning[This page is out of date]
Polls, and the sign-in codes that went with them, were removed from the site on 16 December 2026. Nothing on the site reads the poll files any more. This page is kept for the record, in case polls come back.
:::

A **poll** is one question. A **questionnaire** is a file with one or more polls for one session. Each file in `src/content/polls/` is a questionnaire.

## Writing a questionnaire

```md
---
title: Our Club Website
session: '2026-12-01'
opens: '2026-12-01 18:30'
closes: '2026-12-01 19:50'
polls:
  - id: website-need
    type: yes-no
    text: Do you think we need a website for the club?
  - id: website-improve
    type: choice
    text: What would you like to see improved?
    options:
      - Nothing
      - The way it looks
      - Finding things
    multiple: false
---

Some words to show above the questions.
```

| Setting           | Meaning                                                                               |
| ----------------- | ------------------------------------------------------------------------------------- |
| `title`           | Shown at the top of the page                                                          |
| `session`         | The session date, quoted. Must be a session day in `sessions.md`                      |
| `opens`, `closes` | Optional, quoted Irish times. Defaults are in [Sessions](/docs/how-it-works/sessions) |
| `polls`           | A list of one or more polls                                                           |

Each poll has:

| Setting    | Meaning                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| `id`       | Lowercase letters, numbers and hyphens, with at least one letter. **Unique across all files** |
| `type`     | `yes-no` or `choice`                                                                          |
| `text`     | The question                                                                                  |
| `options`  | For `choice` only: at least two options                                                       |
| `multiple` | For `choice` only: `true` lets people pick more than one                                      |

The file name is the page address (`/polls/<file name>`), so use lowercase letters, numbers and hyphens.

The `id` is the poll's name inside WordPress. Never change it after votes are cast, or the votes will be lost to the poll.

## Checks

The build stops if a file is wrong: missing title, a date that isn't a session, a poll with fewer than two options, a bad `id`, or the same `id` used twice.

## The three states

| State      | When                         | What a ninja sees        |
| ---------- | ---------------------------- | ------------------------ |
| `upcoming` | Before `opens`               | The poll is not open yet |
| `open`     | Between `opens` and `closes` | The voting form          |
| `closed`   | After `closes`               | The results              |

## Voting

1. A ninja signs in with a member code and sees today's questionnaires at `/polls`. A finished one shows **Voted ✓**.
2. On `/polls/<name>` they answer every question and send it.
3. The site checks each answer against the `.md` file before sending it to the plugin.
4. The plugin accepts one vote per code per poll.

The site never logs what was chosen. A vote carries no code, so nobody can tell how someone voted.

## Results

- While a poll is **open**, only totals are shown, never who chose what.
- After it **closes**, the first visit makes the plugin finalise the poll. From then on the results are public.
- When there are too few votes, only the total is shown, so one child's answer can't be guessed.

Results are drawn by the `PollResults` component, which is used by both the questionnaire page and the [projector screen](/docs/how-it-works/projector-screen).
