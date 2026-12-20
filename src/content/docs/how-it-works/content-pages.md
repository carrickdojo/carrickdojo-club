---
title: Content pages
description: Where each page's Markdown and picture live, how pages are published, and how to add an area.
order: 8
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related:
  [
    docs/how-it-works/content-in-markdown,
    docs/how-to/add-a-safeguarding-page,
    docs/reference/docs-front-matter
  ]
tags: [content]
icon: '🗂️'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 10
---

All the content lives in `src/content/`, in a folder for each area. Each page is a Markdown file, and its picture sits beside it. The routes are made by hand, only for the areas the site uses, and each one shows its Markdown. The docs, the safeguarding pages, the courses, the welcome message and the charter share the same front matter, review log, badges and dates.

```text
src/content/
  docs/<section>/<page>.md        shown at /docs/<section>/<page>
  safeguarding/<page>.md          shown at /safeguarding/<page>
  courses/<page>.md               shown at /courses/<page>
  home/welcome-message.md         shown in the About tile on the front page
  home/our-approach-to-data.md    shown at /our-approach (How we handle data)
  news.md                         the news tile on the front page
  home/welcome.svg                its picture
  charter/club-charter.md         shown at /charter
  reviews.md                      the review log
```

Each area has a `section.ts` in its folder with its title and defaults. The route that shows the area is in `src/routes/`: `src/routes/(public)/safeguarding/` has a menu, a landing page and a `[slug]` page, and `src/routes/(public)/charter/+page.svelte` shows the charter. Privacy (`src/content/privacy/`) and About (`src/content/about/`) work the same way, at `/privacy` and `/about`, and the footer links to them once they are published. `src/routes/(public)/courses/` is like safeguarding, but its menu and landing page group a course with its guides: see [Add a course page](/docs/how-to/add-a-course-page).

A page's **slug** is its area and its place in it: `safeguarding/reporting`, `docs/how-to/add-a-docs-page`. It is the name used by `related`, `replacedBy` and the review log. An area whose pages are grouped in section folders (today only the docs) lists them in a `sections.ts` beside its `section.ts`, and every page goes in one of those folders. Other areas keep their pages straight in the area's folder.

A picture is named in the page's front matter, `image: ./welcome.svg` with `imageAlt` describing it, and sits in the same folder.

## Publishing

A page is only on the live site when it says `published: true`. It is checked at build time, and the text of a page that isn't published is never sent to readers. `pnpm run dev` shows every page. See [Docs front matter](/docs/reference/docs-front-matter).

A picture that belongs to an unpublished page is still copied into the build, because pictures are not checked the way text is. Don't put anything private in a picture.

Because the repository is public, anyone can read an unpublished page on GitHub. `published` keeps unfinished pages off the live site. It does not make them private.

## A section's defaults

`section.ts` in each section's folder sets the title, the description and the defaults for its pages:

| Setting         | What it does                                                       |
| --------------- | ------------------------------------------------------------------ |
| `approver`      | Who must review a page: `mentor` or `safeguarding-officer`         |
| `audience`      | Who the pages are for, unless a page says otherwise                |
| `requireReview` | If `true`, a page can't be published until its approver reviews it |

## Review

Log a review in `src/content/reviews.md` with the page name: `safeguarding/reporting` for a safeguarding page, or `docs/how-to/add-a-docs-page` for a docs page. The role must be the page's approver. See [Review a docs page](/docs/how-to/review-a-docs-page).

## Add an area

1. Make a folder in `src/content/`, for example `src/content/library/`, with a `section.ts` like the one in `src/content/safeguarding/`.
2. Add a Markdown file for each page.
3. Make the route in `src/routes/`, for example `src/routes/(public)/library/`. Copy `+page.ts` and `+page.svelte` from `src/routes/(public)/safeguarding/[slug]/`, and change the area name in them.
4. Run `pnpm run docs:dates` after committing, to fill in dates and revisions.

A Markdown file in a folder with no `section.ts` stops the build. Nothing is shown until its route exists.

## Checks

`pnpm run check:content` runs before every build. It stops a published page that still has a placeholder, or a picture without a description. After the build, `pnpm run check:build` confirms that no text from an unpublished page is in the output.

Pages show up on the [docs health page](/docs/health) too.
