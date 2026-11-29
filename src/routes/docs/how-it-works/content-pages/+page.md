---
title: Content pages
description: How a folder holds each page and its pictures, how pages are published, and how to add a section.
order: 8
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related:
  [how-it-works/content-in-markdown, how-to/add-a-safeguarding-page, reference/docs-front-matter]
tags: [content]
icon: '🗂️'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 1
---

Every page on the site is a folder with a `+page.md` in it, and the pictures for that page sit beside it. The folder names are the address. The docs, the safeguarding pages and the front page sections all work this way, and share the same front matter, review log, badges and dates.

```text
src/routes/safeguarding/
  section.ts                  the section's title and defaults
  +layout.svelte              the menu down the side
  +layout.ts                  how the pages are built
  +page.svelte                the landing page, a card for each page
  reporting/
    +page.md                  the page: /safeguarding/reporting
    photo.webp                a picture for that page
```

## Publishing

A page is only on the live site when it says `published: true`. It is checked at build time, and the text of a page that isn't published is never sent to readers. `npm run dev` shows every page. See [Docs front matter](/docs/reference/docs-front-matter).

Because the repository is public, anyone can read an unpublished page on GitHub. `published` keeps unfinished pages off the live site. It does not make them private.

## A section's defaults

`section.ts` in each section's folder sets the title, the description and the defaults for its pages:

| Setting         | What it does                                                       |
| --------------- | ------------------------------------------------------------------ |
| `approver`      | Who must review a page: `mentor` or `safeguarding-officer`         |
| `audience`      | Who the pages are for, unless a page says otherwise                |
| `requireReview` | If `true`, a page can't be published until its approver reviews it |

## Review

Log a review in `src/content/reviews.md` with the page name: `safeguarding/reporting` for a safeguarding page, or `how-to/add-a-poll` for a docs page. The role must be the page's approver. See [Review a docs page](/docs/how-to/review-a-docs-page).

## Add a section

1. Make a folder in `src/routes/`, for example `src/routes/library/`.
2. Add a `section.ts` like the one in `src/routes/safeguarding/`.
3. Copy `+layout.svelte`, `+layout.ts` and `+page.svelte` from `src/routes/safeguarding/`, and change the area name in them.
4. Add a folder with a `+page.md` for each page. Run `npm run docs:dates` to fill in dates and revisions.

A `+page.md` in a folder with no `section.ts` stops the build. The front page sections are different: they are plain files in `src/content/home/`, shown in `order`, with no address of their own.

## Checks

`npm run check:content` runs before every build. It stops a published page that still has a placeholder, or a picture without a description. After the build, `npm run check:build` confirms that no text from an unpublished page is in the output.

Pages show up on the [docs health page](/docs/health) too.
