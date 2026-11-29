---
title: Code standards
description: The rules our code follows, and the checks that enforce them.
order: 1
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
tracks: sveltekit
appliesTo: '3.4'
tags: [tooling, accessibility]
icon: '✅'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 10
---

## The checks

Two commands must pass before a change is merged:

- `npm run check` runs `svelte-check`, which finds type errors.
- `npm run lint` runs Prettier and ESLint. ESLint uses type-aware rules, so it catches unsafe code that plain linting misses.

`npm run format` fixes formatting for you. In VS Code, turn on format on save.

If the editor and the command line disagree, the command line is right. Restart the ESLint and Svelte language servers.

## Formatting

Prettier decides. The settings are in `prettier.config.js`: tabs for indenting, single quotes, no trailing commas and 100 characters per line. Don't argue with Prettier.

## SvelteKit 3 rules

- Import environment details from `$app/env`, and environment variables from `$app/env/private`.
- Import `Handle` from `@sveltejs/kit/hooks`.
- Import our own code as `#lib/...`, and include the `.ts` extension, for example `#lib/server/helpers.ts`. Don't use `$lib`.
- Type pages with `PageProps` and `LayoutProps` from `./$types`.
- Write internal links with `resolve()` from `$app/paths`, using a real route ID. ESLint enforces this.

## Where code goes

- Anything that talks to WordPress or uses a secret goes in `src/lib/server/`. That folder can never reach the browser.
- Shared pieces of page go in `src/lib/components/`.
- Don't repeat code. If two pages need it, make it a component or helper.

## Writing code

- Write for the next person. Comment **why**, not what.
- Check values from outside the site, such as front matter and form data, before using them. Never trust them.
- Write error messages a young ninja can understand, and tell them what to do.
- Never log a code, a token, an answer or the secret.
- Keep defaults, such as names and settings, unless there is a reason to change them.

## Accessibility

- Every page has a skip link, and the current page is marked with `aria-current`.
- Don't use colour alone to carry meaning.
- Respect reduced motion: switch animations off when the computer asks for that.
- Nothing flashes.
- Text must be easy to read in both the day and night themes.
- Buttons and links must work with a keyboard.

## Before you ask for a merge

1. `npm run check` and `npm run lint` pass.
2. `npm run build` passes if you changed content files or anything the build uses.
3. The docs are updated, and there is a [changelog](/docs/reference/changelog) entry.

`npm run verify` does the dates, `lint`, `check` and `build` in one go, and stops at the first failure. It can rewrite docs front matter, so commit or stage your work first.
