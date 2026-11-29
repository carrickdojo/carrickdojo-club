---
title: Add a safeguarding page
description: Where safeguarding pages live, how they differ from docs, and how they are reviewed.
order: 5
level: beginner
volatility: low
status: needs-review
assisted: true
related: [how-to/review-a-docs-page, how-to/add-a-docs-page]
tags: [content, privacy]
icon: '🛡️'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 3
---

Safeguarding pages are public pages for parents and mentors at `/safeguarding`. They are a [content collection](/docs/how-it-works/content-collections): kept apart from the docs, but with the same front matter, review log and badges.

## Where they live

Each page is a Markdown file in `src/content/safeguarding/`. The file name is the address: `reporting.md` is `/safeguarding/reporting`. The landing page at `/safeguarding` lists them by their `order`.

## Drafts

A page with `status: draft` is only shown when you run `npm run dev`. The live site leaves it out of the menu and the landing page, and the address returns "not found". Use `draft` for a page that is still being written. Change it to `needs-review` when it is ready for the Safeguarding Officer.

## Writing one

1. Make the file in `src/content/safeguarding/` with the front matter described in [Docs front matter](/docs/reference/docs-front-matter). `tags`, `tracks` and `appliesTo` aren't needed.
2. Keep it short, in plain words, and stick to the club's policy. Never invent policy.
3. Run `npm run docs:dates`. It fills in the dates and revisions for these pages too.

## Review

A safeguarding page is never trusted until a mentor has reviewed it. Log the review in `src/content/reviews.md` like a docs review, but use the page name with the `safeguarding/` prefix:

```md
- page: safeguarding/reporting
  date: '2026-12-01'
  role: mentor
  outcome: ok
```

Then set the page's `status` to `reviewed`. See [Review a docs page](/docs/how-to/review-a-docs-page) for the rest.
