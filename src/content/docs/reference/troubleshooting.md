---
title: Troubleshooting
description: Common errors and how to fix them.
order: 1
level: intermediate
volatility: high
status: needs-review
published: true
assisted: true
tracks: sveltekit
appliesTo: '3.4'
tags: [troubleshooting, tooling]
icon: '🩹'
created: '2026-11-23'
updated: '2026-11-30'
revisions: 19
---

## `Module '"$app/env/private"' has no exported member 'X'`

The types for `$app/env/private` are generated from `src/env.ts`. After adding or changing a variable there, run `npx svelte-kit sync` in the project folder, or restart `npm run dev`.

## `.md` page shows raw Markdown, or 404s

- mdsvex only handles `.svx` by default. `vite.config.ts` sets `extensions: ['.md']` in the `mdsvex({...})` options.
- For Markdown pages, SvelteKit also needs `extensions: ['.svelte', '.md']` in the `sveltekit({...})` options.

## `Cannot find module '....md' or its corresponding type declarations`

TypeScript needs `src/md.d.ts`, which declares `.md` imports as Svelte components. Restart the Svelte language server after adding it.

## The build says a date `is not a session day in sessions.md`

A poll file has a `session` date that isn't a real session day. `npm run dev` treats every date as a session, but a build uses the real schedule. Set the poll's `session` back to a real session day. See [Testing polls at home](/docs/getting-set-up/local-test-session).

## Sign-in says `That code isn't valid for today's session`

The site and plugin are talking correctly, but WordPress has no codes for today. Generate them on the **Polls** page in WordPress, with today's date. Codes only work on their own day.

## The page is broken, with `__SVELTEKIT_HAS_REROUTE__` or `failed to connect to websocket` in the console

Another project's dev server (or a service worker it registered) may be using the same address, `localhost:5173`. Run `ss -ltnp | grep 5173` to see what is listening, stop it, and restart `npm run dev` here. In Firefox, `about:serviceworkers` lists service workers to unregister.

## Lint says `Unsafe assignment of an error typed value` for `__BUILD_INFO__`

`src/app.d.ts` must import the type as `#lib/build-info.ts`, not `$lib/build-info`. We don't use `$lib`.

## The editor and the command line disagree about errors

`npm run check` and `npm run lint` are the source of truth. If the editor still shows errors after they pass, restart the editor's servers: **ESLint: Restart ESLint Server** and **Svelte: Restart Language Server** from the command palette (`Ctrl+Shift+P`).

## A commit is stopped with `leaks found`

The pre-commit check found something that looks like a secret in the files you are committing. It prints the file, the line and the rule, with the secret hidden. If it is a real secret, treat it as stolen and follow [Secrets scanning](/docs/standards/secrets-scanning). If it is harmless, such as an example value, add `gitleaks:allow` to the end of that line, or ask the webmaster to add it to `.gitleaks.toml`.

## The Gitleaks run on GitHub fails with a licence error

The `GITLEAKS_LICENSE` secret is missing or wrong. A repository secret by that name is under **Settings, Secrets and variables, Actions**. Pull requests from forks never get secrets, so the scan can't run on them.

## Every page's `revisions` goes up when I run `npm run docs:dates`

`revisions` is the number of commits that changed the page, so it rises when many pages were committed since the last run, for example after a rename or a big change. Commit the new numbers, then run `npm run docs:dates` again. It should say "All dates are up to date". If it keeps changing pages, tell the webmaster.
