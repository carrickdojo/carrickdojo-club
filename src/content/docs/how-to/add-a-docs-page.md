---
title: Add a docs page
description: How to add a page to these docs, or a whole new section.
order: 2
level: beginner
volatility: medium
status: needs-review
published: true
assisted: true
related: [docs/how-to/review-a-docs-page, docs/reference/docs-front-matter]
tags: [content]
icon: '📄'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 20
---

Docs pages are Markdown files. Adding one needs no code.

## The quick way

In the project folder, this makes a new page with good defaults (today's dates, `status: needs-review`, `volatility: medium`, `published: false`):

```bash
pnpm run docs:new -- how-to/my-guide "My guide"
```

Then fill in the description and write the page. A new page is not published, so it only shows when you run `pnpm run dev`. Change it to `published: true` when it is ready. The longer steps below explain each setting.

## Dates

Every page has a `created` and an `updated` date. You don't type them by hand. Before you commit, run this in the project folder. It sets `created` from the page's first commit, and `updated` to today for any page you have changed:

```bash
pnpm run docs:dates
```

`revisions` is the number of commits that changed the page. When the script saves a number it adds one for the commit you are about to make, so after you commit, running it again changes nothing. See [Docs front matter](/docs/reference/docs-front-matter).

Dates matter for technical docs. A reader needs to know how old a page is.

## Add a page

1. Pick the section. The sections are folders in `src/content/docs/`:

   | Folder           | Section            |
   | ---------------- | ------------------ |
   | `start-here`     | Start here         |
   | `getting-set-up` | Getting set up     |
   | `how-it-works`   | How our site works |
   | `technologies`   | The technologies   |
   | `how-to`         | How-to guides      |
   | `standards`      | Our standards      |
   | `reference`      | Reference          |

2. Make a Markdown file in it, such as `src/content/docs/how-to/my-guide.md`. The section folder and the file name become the address: `/docs/how-to/my-guide`. Any picture goes in the same folder and is named in the front matter with `image` and `imageAlt`.
3. Start it with front matter:

   ```md
   ---
   title: My guide
   description: One line that says what the page is for.
   order: 3
   level: beginner
   published: true
   ---
   ```

   `order` sorts pages within the section. `level` is `beginner`, `intermediate` or `advanced`. `published` must be `true` for the page to show on the live site.

4. Write the page below the front matter.
5. Open `/docs` with `pnpm run dev` running and check the sidebar, the breadcrumbs and your links.
6. Run `pnpm run lint`. Prettier formats Markdown too.
7. Add a changelog entry.

## Writing tips

- Start with what the reader will be able to do.
- Use short sentences and plain words. Many readers are young.
- Give every command a one-line description, and say which folder to run it in.
- Link to related pages with paths like `/docs/how-it-works/typing`.
- Don't put curly braces in normal text. Inside a code block they are fine.

## Add a section

1. Add an entry to `src/content/docs/sections.ts`, with a `slug` that matches the folder name and a `title`.
2. Create the folder and add at least one page. A section with no pages is hidden.

The order in `sections.ts` is the order in the sidebar.
