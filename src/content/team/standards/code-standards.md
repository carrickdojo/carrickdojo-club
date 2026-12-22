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
updated: '2026-12-22'
revisions: 20
---

## The checks

Two commands must pass before a change is merged:

- `pnpm run check` runs `svelte-check`, which finds type errors.
- `pnpm run lint` runs Prettier and ESLint. ESLint uses type-aware rules, so it catches unsafe code that plain linting misses.

`pnpm run format` fixes formatting for you. In VS Code, turn on format on save.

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

- Anything that uses a secret or talks to the database goes in `src/lib/server/`. That folder can never reach the browser.
- Shared pieces of page go in `src/lib/components/`.
- Don't repeat code. If two pages need it, make it a component or helper.

## Writing code

- Write for the next person, and assume they are just starting to code. See [Comments](#comments) below.
- Check values from outside the site, such as front matter and form data, before using them. Never trust them.
- Write error messages a young ninja can understand, and tell them what to do.
- Never log a code, a token, an answer or the secret.
- Keep defaults, such as names and settings, unless there is a reason to change them.

## Comments

Many of our contributors are young or new to programming, so comments are part of the code, not an extra.

- **Every file starts with a short comment** saying what the file is for and where it fits in the site. Two to four lines is enough.
- **Every function, exported value and tricky block gets a comment** saying what it does and why, in plain words. If it uses a technical word, explain it the first time.
- **Explain anything that looks like magic.** For a regular expression, say what it matches and give an example. For a config option or a workaround, say why it is there.
- **Don't comment the obvious.** `// add one` above `count + 1` helps nobody. Say why instead of repeating the code.
- **Keep comments true.** When you change code, change its comment in the same commit.
- Svelte files put the file comment at the top of the `<script>` block. Markdown pages explain themselves in their text.

```ts
// Turns "Add a Poll" into "add-a-poll", the form used in web addresses.
// The regular expression replaces every run of characters that aren't letters or numbers
// with one dash, for example "a  b!" becomes "a-b-".
const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
```

## Accessibility

- Every page has a skip link, and the current page is marked with `aria-current`.
- Don't use colour alone to carry meaning.
- Respect reduced motion: switch animations off when the computer asks for that. Anything that moves for its own sake (not a button pressed to play something) asks `motion.allowed('<part>')` from `src/lib/motion.svelte.ts`, so a member's own motion settings are followed too. Add the part to `MOTION_ASPECTS` in `src/lib/motion.ts`. For movement that CSS and the browser's own animation tool cannot do well (springs, staggers, sequences), use the Motion library through `loadMotionMini()` or `loadMotion()` in `src/lib/animate.ts`: they load it only when needed, so never `import 'motion'` at the top of a file. Try things out on `/lab/motion` (shown only in `pnpm run dev`).
- Nothing flashes.
- Text must be easy to read in both the day and night themes.
- Buttons and links must work with a keyboard.

## Before you ask for a merge

1. `pnpm run check` and `pnpm run lint` pass.
2. `pnpm run build` passes if you changed content files or anything the build uses.
3. The docs are updated, and there is a [changelog](/team/reference/changelog) entry.

`pnpm run verify` does the dates, `check`, `lint` and `build` in one go, and stops at the first failure. It can rewrite docs front matter, so commit or stage your work first.
