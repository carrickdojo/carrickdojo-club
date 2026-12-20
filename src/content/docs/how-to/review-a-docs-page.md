---
title: Review a docs page
description: How a person checks a docs page, and how to log the review.
order: 4
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [docs/how-to/add-a-docs-page, docs/reference/docs-front-matter]
tags: [content]
icon: '🔍'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 17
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

Reviewing is done on the site by a member with the `reviewer` role (or the Safeguarding Officer for any page). The webmaster gives the role with `pnpm run roles:grant <email> reviewer`.

1. Sign in and open **Review** in the sidebar. The queue lists the pages that need a review, most urgent first, as cards. The chips at the top filter them by reason.
2. Open a page. The screen has two panes: the page on the left, and your review on the right. Read the page and **do** what it says: run the commands, click the links, follow the steps. The text is fetched from GitHub for the commit the site was built from, so it works for pages that are not published too. If the page has a draft saved on the site, the screen shows the draft instead, says so, and your review covers the draft. The **Edit** tab lets you change the text of the page and save it as a draft (nothing goes live); you can discard the draft there too. The webmaster also has a **Publish** tab, which shows what publishing would change and what stops it. Publishing itself is done on the **Publish** screen, where the webmaster ticks pages and publishes them together in one commit (the approved texts and the review log lines), and Vercel then deploys it. The **History** tab has the earlier reviews and the GitHub links.
3. Check it against the code or the live site. Is anything wrong, missing or out of date? If a page was reviewed before, the **Changes** tab shows what changed since, in red and green. The **Details** tab lists every front-matter setting of the page (read-only for now), and says which ones count as an edit.
4. Fix problems in the page itself (a change in git, like any other).
5. Choose an outcome and save: **Approve** (nothing wrong), **Approve, after I fixed it**, or **Needs work** (with a note saying what to fix). After saving, **Next page to review** takes you straight on.
6. Add a changelog entry if you changed what the page says.

## How an approval reaches the live site

An approval saved on the site is not public yet. The webmaster publishes approvals:

1. Run `pnpm run reviews:export` in the project folder. It writes every review into `src/content/reviews.md`.
2. Look at the change with `git diff`, then commit and merge as usual.
3. The next build reads the log. The page shows **Reviewed**, the Trusted badge and its freshness, and a published safeguarding page is allowed through the build.

The review applies to the exact text it was made on. Each review has a fingerprint of the page's text (the front matter is left out). If the text is edited afterwards, the page goes back to **Needs review**, shows **Edited since its last review**, and a published page in a section that needs a review stops the build until it is reviewed again. Changing only the front matter, such as dates, does not count as an edit.

## The log

`src/content/reviews.md` is made by the export. Don't edit it by hand: the next export replaces it (and the script refuses to drop an entry that only the file has, unless you run it with `--force`). Each entry is:

| Setting   | Meaning                                                                    |
| --------- | -------------------------------------------------------------------------- |
| `page`    | The page's slug, such as `docs/how-it-works/typing`                        |
| `date`    | The date of the review, quoted                                             |
| `role`    | `mentor`, `safeguarding-officer`, or `ninja` for an older ninja review     |
| `outcome` | `ok` (nothing wrong), `updated` (you fixed it) or `needs-work` (not fixed) |
| `hash`    | The fingerprint of the page text. Older entries don't have one             |

## Rules

- **The log has no names and no notes.** The repository is public. Notes stay in the database, and only reviewers see them.
- Only a review by the page's approver, or by the Safeguarding Officer, with `ok` or `updated` makes a page `reviewed`. A ninja review is useful feedback but doesn't count for this.
- An older entry without a `hash` counts for any version of the page.
- Never delete old reviews. The history is kept.

## When a review runs out

If a `reviewed` page has gone past its fresh time, the build prints a warning, for example `docs: "docs/how-it-works/typing" is due for review`. Nothing breaks. Review the page again on the site and publish the approval, and the warning goes away.

## Finding pages that need review

Open [Docs health](/docs/health), linked at the bottom of the sidebar. It lists every page that is:

- 🥀 **Overdue for review**: a mentor's review has run out.
- 🧭 **Drifted**: the tool has moved on since the page was written.
- 👀 **Not reviewed yet**: no mentor has checked it.
- 🏝️ **Orphaned**: no other page links to it, in `related` or in the text.

Fix the page, review it, and it drops off the list. To stop a page being orphaned, add it to another page's `related` list or link to it.
