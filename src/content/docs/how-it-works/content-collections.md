---
title: Content collections
description: How folders of Markdown become public pages and front page sections, and how to add one.
order: 8
level: intermediate
volatility: medium
status: needs-review
assisted: true
related:
  [how-it-works/content-in-markdown, how-to/add-a-safeguarding-page, reference/docs-front-matter]
tags: [content]
icon: '🗂️'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 1
---

A **collection** is a folder in `src/content/` of plain Markdown files. The safeguarding pages, the charter and the front page sections are all collections. They use the same front matter, review log, badges and dates as the docs, so they are checked the same way.

## The two kinds

| Kind     | What it makes                                                                        |
| -------- | ------------------------------------------------------------------------------------ |
| `pages`  | A landing page at `/<collection>` and a page for each file at `/<collection>/<file>` |
| `blocks` | Sections of the front page, shown in `order`. They have no address of their own      |

## How a `pages` collection looks

- `index.md`, if you write one, is the landing page. If there is none, the landing page shows the collection's description.
- Every other file is a page. The landing page lists them as cards, and a menu appears down the side. A collection with only an `index.md` has no menu.
- Files go straight in the folder. Sub-folders are not read.
- Pages are shown by their `order`.

## Drafts

A page with `status: draft` is only shown when you run `npm run dev`. The live site leaves it out of the menu and the landing page, and its address returns "not found". If every page in a collection is a draft, the collection has no page on the live site at all.

## Review

Log a review in `src/content/reviews.md` with the page name `<collection>/<file>`, for example `charter/index`. See [Review a docs page](/docs/how-to/review-a-docs-page).

## Add a collection

1. Make the folder in `src/content/`, for example `src/content/library/`.
2. Add it to the list in `src/content/collections.ts`: its `slug`, `title`, `kind` and `description`.
3. Add its folder to **both** lists in `src/lib/collections.ts`.
4. Add the Markdown files. Run `npm run docs:dates` to fill in dates and revisions.

The folders are written out in `src/lib/collections.ts` on purpose. It means nothing else in `src/content`, such as the polls, can end up in a public page by accident.

Collections show up on the [docs health page](/docs/health) too.
