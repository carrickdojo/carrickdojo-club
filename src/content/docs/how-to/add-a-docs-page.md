---
title: Add a docs page
description: How to add a page to these docs, or a whole new section.
order: 2
level: beginner
volatility: medium
status: needs-review
tags: [content]
icon: '📄'
created: '2026-11-29'
updated: '2026-11-29'
---

Docs pages are Markdown files. Adding one needs no code.

## Dates

You never type dates. The site works them out from git: **created** is the page's first commit and **updated** is the last commit that changed it. Dates matter for technical docs, because a reader needs to know how old a page is.

If git can't give a date, for example when a page was renamed, add `created: '2026-11-29'` to the front matter. That one always wins. The front matter `updated` is only used when git history isn't available.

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

2. Create a file in that folder, such as `src/content/docs/how-to/my-guide.md`. The file name becomes the address: `/docs/how-to/my-guide`.
3. Start it with front matter:

   ```md
   ---
   title: My guide
   description: One line that says what the page is for.
   order: 3
   level: beginner
   ---
   ```

   `order` sorts pages within the section. `level` is `beginner`, `intermediate` or `advanced`.

4. Write the page below the front matter.
5. Open `/docs` with `npm run dev` running and check the sidebar, the breadcrumbs and your links.
6. Run `npm run lint`. Prettier formats Markdown too.
7. Add a changelog entry.

## Writing tips

- Start with what the reader will be able to do.
- Use short sentences and plain words. Many readers are young.
- Give every command a one-line description, and say which folder to run it in.
- Link to related pages with paths like `/docs/how-it-works/polls`.
- Don't put curly braces in normal text. Inside a code block they are fine.

## Add a section

1. Add an entry to `src/content/docs/sections.ts`, with a `slug` that matches the folder name and a `title`.
2. Create the folder and add at least one page. A section with no pages is hidden.

The order in `sections.ts` is the order in the sidebar.
