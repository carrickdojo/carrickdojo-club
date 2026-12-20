---
title: Add a safeguarding page
description: Where safeguarding pages live, how they differ from docs, and how they are reviewed.
order: 5
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [team/how-to/review-a-docs-page, team/how-to/add-a-docs-page]
tags: [content, privacy]
icon: '🛡️'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 11
---

Safeguarding pages are public pages for parents and mentors at `/safeguarding`. They are [content pages](/team/how-it-works/content-pages): kept apart from the docs, but with the same front matter, review log and badges.

## Where they live

Each page is a Markdown file in `src/content/safeguarding/`. The file name is the address: `reporting.md` is `/safeguarding/reporting`. The landing page at `/safeguarding` lists the pages by their `order`. A picture goes beside the file and is named in the front matter with `image` and `imageAlt`. The route that shows them is `src/routes/safeguarding/`.

## Published or not

A page is only on the live site when it says `published: true`. Without it, a page is only shown when you run `pnpm run dev`. The live site leaves it out of the menu and the landing page, and the address shows a "not found" page instead of the text.

The site won't let a safeguarding page be published until the Safeguarding Officer has reviewed it, and it won't publish a page that still has `TO BE COMPLETED` or `TODO` in it. The repository is public, so an unpublished page can still be read on GitHub.

## Writing one

1. Make a file in `src/content/safeguarding/`, such as `my-page.md`, with the front matter described in [Docs front matter](/team/reference/docs-front-matter). `tags`, `tracks` and `appliesTo` aren't needed. Leave `published: false`.
2. Keep it short, in plain words, and stick to the club's policy. Never invent policy.
3. Run `pnpm run docs:dates`. It fills in the dates and revisions for these pages too.

## Review

A safeguarding page is never trusted until the Safeguarding Officer has reviewed it. Log the review in `src/content/reviews.md` like a docs review, but with the role `safeguarding-officer` and the page name with the `safeguarding/` prefix:

```md
- page: safeguarding/reporting
  date: '2026-12-01'
  role: safeguarding-officer
  outcome: ok
```

Then set the page's `status` to `reviewed` and `published` to `true`. See [Review a docs page](/team/how-to/review-a-docs-page) for the rest.
