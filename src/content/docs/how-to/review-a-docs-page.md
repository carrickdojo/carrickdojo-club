---
title: Review a docs page
description: How a person checks a docs page, and how to log the review.
order: 4
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [how-to/add-a-docs-page, reference/docs-front-matter]
tags: [content]
icon: '🔍'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 12
---

Anyone can write a docs page, but only a person can say it is correct. Pages written with help from AI start as `needs-review`. They show as not yet checked until a mentor reviews them.

## What the front matter means

| Setting      | Meaning                                                          |
| ------------ | ---------------------------------------------------------------- |
| `status`     | `needs-review` (nobody has checked it) or `reviewed`             |
| `published`  | `true` to show the page on the live site. Default `false`        |
| `volatility` | How quickly the page goes out of date: `low`, `medium` or `high` |

Volatility sets how long a review stays fresh:

| Volatility | Needs a new review after | Example                                  |
| ---------- | ------------------------ | ---------------------------------------- |
| `low`      | 12 months                | Privacy rules, how sessions work         |
| `medium`   | 6 months                 | How polls work                           |
| `high`     | 3 months                 | Anything about SvelteKit versions, setup |

## How to review a page

1. Read the page and **do** what it says: run the commands, click the links, follow the steps.
2. Check it against the code or the live site. Is anything wrong, missing or out of date?
3. Fix problems in the page.
4. Add an entry at the bottom of the list in `src/content/reviews.md`:

   ```md
   reviews:

   - page: how-to/add-a-poll
     date: '2026-12-01'
     role: mentor
     reviewer: Bryan # optional
     outcome: ok
     note: Followed the steps on a laptop. Works.
   ```

5. If the outcome is `ok` or `updated`, change the page's `status` to `reviewed`.
6. Add a changelog entry if you changed what the page says.

## The entry

| Setting    | Meaning                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| `page`     | The page's address without `/docs/`, such as `how-it-works/polls`          |
| `date`     | The date of the review, quoted                                             |
| `role`     | `mentor`, or `ninja` for a ninja checking the page is easy to read         |
| `reviewer` | Optional. A mentor's name. Never for a ninja: it is removed if added       |
| `outcome`  | `ok` (nothing wrong), `updated` (you fixed it) or `needs-work` (not fixed) |
| `note`     | Optional. One or two lines on what you found                               |

## Rules

- **Ninja reviews never record a name.** If one is added, the site removes it.
- Only a **mentor** review with `ok` or `updated` makes a page `reviewed`. A ninja review is useful feedback but doesn't count for this.
- The log is public on the site. The name is optional, so leave it out if you prefer.
- Never delete old entries. The log is the history.

## When a review runs out

If a `reviewed` page has gone past its fresh time, the build prints a warning, for example `docs: "how-it-works/polls" is due for review`. Nothing breaks. Review the page, add a new log entry, and the warning goes away.

## Finding pages that need review

Open [Docs health](/docs/health), linked at the bottom of the sidebar. It lists every page that is:

- 🥀 **Overdue for review**: a mentor's review has run out.
- 🧭 **Drifted**: the tool has moved on since the page was written.
- 👀 **Not reviewed yet**: no mentor has checked it.
- 🏝️ **Orphaned**: no other page links to it, in `related` or in the text.

Fix the page, review it, and it drops off the list. To stop a page being orphaned, add it to another page's `related` list or link to it.
