---
title: Content in Markdown
description: How docs, polls and the session schedule are written as Markdown files, and how they are checked.
order: 3
level: beginner
volatility: medium
status: needs-review
published: true
assisted: true
tags: [content]
icon: '📝'
created: '2026-11-29'
updated: '2026-12-17'
revisions: 13
---

Most of our content is Markdown (`.md`) files. The web team edits them like any other file, and the site reads them. This is done with [mdsvex](https://mdsvex.pages.dev/).

| Folder                      | What it holds                                                  |
| --------------------------- | -------------------------------------------------------------- |
| `src/content/docs/`         | These docs: a Markdown file for each page, in a section folder |
| `src/content/safeguarding/` | The safeguarding pages, one file each                          |
| `src/content/courses/`      | The course pages and their guides, one file each               |
| `src/content/home/`         | The welcome message (front page) and "How we handle data"      |
| `src/content/charter/`      | The club charter                                               |
| `src/content/polls/`        | One file per questionnaire (not used at the moment)            |
| `src/content/sessions.md`   | The session schedule (not used at the moment)                  |
| `src/content/news.md`       | The news on the front page, newest first                       |

## Front matter

Each file starts with front matter: settings between two `---` lines. The rules:

- Use **block style**, one setting per line. Inline objects such as `{ a: 1 }` are not supported.
- **Quote** times and dates, for example `'19:00'` and `'2026-12-01'`. Unquoted, YAML turns them into other things.
- Use spaces, not tabs, for indenting.

## How the site reads it

The site loads front matter only, using `import.meta.glob` with the `?metadata` query. The page body is loaded separately, one page at a time, so a long docs page never slows down the menu.

## Checks at build time

The front matter of every page is checked when the site is built, and so are published pages (no placeholders such as `TODO`, and a description for every picture). A mistake stops the build with a message that says which page and what is wrong. This is deliberate. A broken file can never reach the live site. See [Troubleshooting](/docs/reference/troubleshooting).

The poll files and the session schedule are not checked at the moment, because nothing reads them.

## Writing Markdown for the site

- Don't put curly braces in normal text. mdsvex treats them as code. Inside a code span or code block they are fine.
- Link to other docs pages with a path like `/docs/how-it-works/architecture`.
- A page can import a component. See `src/content/docs/reference/site-information.md`.

## Docs pages

A docs page needs this front matter:

```md
---
title: Page title
description: One line shown in lists
order: 1
level: beginner
---
```

`level` is `beginner`, `intermediate` or `advanced`. `order` sorts pages inside their section. The section is the folder the file is in, and the section list and order are in `src/content/docs/sections.ts`. A section with no pages is hidden.
