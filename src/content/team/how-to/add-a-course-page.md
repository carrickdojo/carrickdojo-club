---
title: Add a course page
description: Where course pages live, how a course and its guides are grouped in the menu, and how to add one.
order: 6
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related:
  [
    team/how-it-works/content-pages,
    team/how-to/review-a-docs-page,
    team/how-to/add-a-safeguarding-page
  ]
tags: [content]
icon: '🎓'
created: '2026-12-16'
updated: '2026-12-20'
revisions: 1
---

Courses are public pages at `/courses`, for ninjas and mentors. They are [content pages](/team/how-it-works/content-pages): kept apart from the docs, but with the same front matter, review log and badges.

## Where they live

Each page is a Markdown file in `src/content/courses/`. The file name is the address: `build-a-web-app.md` is `/courses/build-a-web-app`. The route that shows them is `src/routes/courses/`. The area's settings are in `src/content/courses/section.ts`: a mentor must review a page before it can be published.

## A course and its guides

A course is one page. Its guides are more pages whose file names start with the course's file name and a dash:

```text
src/content/courses/
  build-a-web-app.md                the course
  build-a-web-app-ninja-guide.md    a guide, part of the course
  build-a-web-app-mentor-guide.md   a guide, part of the course
```

The menu shows the course as a group that opens to its own page ("Overview") and its guides. The landing page at `/courses` has one card for each course, not one for each guide. The grouping is done by `src/lib/courses.ts`.

Be careful with names. A page is part of a course whenever its name starts with another page's name and a dash, so `intro.md` and `intro-to-svelte.md` would be grouped even if you meant two courses. Give each course a name that no other course name starts with.

Use `menuTitle` for the short name in the menu, such as `Ninja guide`, and `audience: ninja` or `audience: mentor` to label who a guide is for. The audience is only a label: the whole site is public.

## Writing one

1. Make a file in `src/content/courses/` with the front matter described in [Docs front matter](/team/reference/docs-front-matter). Leave `published: false` until it is reviewed. `tags`, `tracks` and `appliesTo` aren't needed. Don't put a colon in the `title`, because YAML reads it wrongly.
2. Write it in Markdown. Don't put curly braces in normal text.
3. Run `pnpm run docs:dates` to fill in the dates and revisions.

## Making it look good

These mdsvex features are switched on. The VS Code preview doesn't draw them, so check them with `pnpm run dev`.

- **A callout:** `:::tip[Title]`, then the text, then `:::` on a line of its own. The kinds are `note`, `tip`, `important`, `warning` and `caution`.
- **A contents list:** `::toc[On this page]` on a line of its own.
- **A diagram:** a code block in the language `mermaid`. It is drawn in the browser by mermaid.

````md
```mermaid title="A short title"
graph LR
  A[First] --> B[Second]
```
````

## Review

A course page needs a mentor's review before it can be published. Log it in `src/content/reviews.md` like a docs review, with the page name starting `courses/`:

```md
- page: courses/build-a-web-app
  date: '2026-12-16'
  role: mentor
  outcome: ok
```

Then set the page's `status` to `reviewed` and `published` to `true`. A published page with no mentor review stops the production build, and only gives a warning in `pnpm run dev`. See [Review a docs page](/team/how-to/review-a-docs-page) for the rest.
