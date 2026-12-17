---
title: The technologies
description: The tools the club site is built with, and where to learn more about each.
order: 1
level: beginner
volatility: high
status: needs-review
published: true
assisted: true
tracks: sveltekit
appliesTo: '3.4'
tags: [tooling]
icon: '🧰'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 14
---

These are the main tools. The exact versions in the current build are on the [Site information](/docs/reference/site-information) page.

| Tool                                                | What it does for us                                                                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [SvelteKit](https://svelte.dev/docs/kit)            | The framework: pages, routing, forms and server code (version 3)                                                             |
| [Svelte](https://svelte.dev/docs/svelte)            | How we write pages and components (version 5, using runes)                                                                   |
| [Tailwind CSS](https://tailwindcss.com/docs)        | Styling with utility classes (version 4)                                                                                     |
| [mdsvex](https://mdsvex.pages.dev/)                 | Lets Markdown files be pages and components                                                                                  |
| [TypeScript](https://www.typescriptlang.org/docs/)  | Adds types, so many mistakes are found before the site runs                                                                  |
| [Vite](https://vite.dev/guide/)                     | The dev server and build tool                                                                                                |
| [Prettier](https://prettier.io/docs/)               | Formats the code the same way for everyone                                                                                   |
| [ESLint](https://eslint.org/docs/latest/)           | Finds mistakes and risky code                                                                                                |
| [Vercel](https://vercel.com/docs)                   | Hosts the live site                                                                                                          |
| [Neon](https://neon.com/docs)                       | The Postgres database for email accounts (EU)                                                                                |
| [Better Auth](https://www.better-auth.com/docs)     | Email sign-in, running inside our own site                                                                                   |
| [shadcn-svelte](https://www.shadcn-svelte.com/docs) | Ready-made interface parts (the sidebar). The code is copied into `src/lib/components/ui/`, so it is ours to read and change |
| [Bits UI](https://bits-ui.com/docs)                 | The accessible building blocks under shadcn-svelte                                                                           |
| [Lucide](https://lucide.dev)                        | The icons used by the shadcn-svelte parts                                                                                    |

## Learning

- The SvelteKit and Svelte tutorials at svelte.dev are the best place to start.
- Read the code in `src/routes/(public)/account/signin/` for a small, real example of a page with a form.
- Check the docs for the **version we use**. Svelte 5 and SvelteKit 3 are different from older versions, and older tutorials may not apply.

## Choosing something new

Before adding a package, check whether we already have something that does the job, and whether it is still looked after. Every package is code we depend on. Tell the webmaster before adding one.
