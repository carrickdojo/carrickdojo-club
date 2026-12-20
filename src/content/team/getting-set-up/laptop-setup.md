---
title: Laptop setup
description: Get the club site running on your own computer.
order: 1
level: beginner
volatility: high
status: needs-review
published: true
assisted: true
tags: [setup, tooling]
icon: '💻'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 19
---

These steps assume Linux. Run each command in the folder shown.

## What you need

- **Git**, to get the code.
- **Node.js** and **pnpm**. This project uses **pnpm**, not npm or yarn. If your Node version is too old, `pnpm install` stops and tells you, because the project sets `engine-strict`.
- A code editor. We use **VS Code** with the extensions listed in `.vscode/extensions.json`: Svelte, Prettier, ESLint, Tailwind CSS and mdsvex. VS Code offers to install them when you open the project.
- **Firefox** (or LibreWolf) for checking pages.

Set VS Code to format on save so Prettier keeps the code tidy.

## Get the code

Run these in the folder where you keep projects. This downloads the repository and moves into it:

```bash
git clone https://github.com/carrickdojo/carrickdojo-club.git
cd carrickdojo-club
git switch dev
```

`git switch dev` moves you to the `dev` branch, where all work happens. See [Branches and deploys](/team/how-it-works/branches-and-deploys).

## Install and run

In the project folder:

```bash
pnpm install
pnpm run dev
```

`pnpm install` downloads the packages, and `pnpm run dev` starts the site at http://localhost:5173. Leave it running while you work. It reloads the page when you save a file.

If port 5173 is already in use by another project, Vite uses the next free port and prints it. Check which address it shows.

## Environment variables

You don't need any to browse the docs. To try email accounts you need `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env.local`. Ask the webmaster for the database address. The full list is in [Branches and deploys](/team/how-it-works/branches-and-deploys).

## Check for secrets before you commit (optional)

We scan for secrets such as passwords and keys on GitHub. You can also scan on your own computer, so a secret is stopped before it is committed. It is a good habit, and you can skip it. The steps are in [Secrets scanning](/team/standards/secrets-scanning): install gitleaks, then run `pnpm run hooks:install` once in the project folder.

## Check your work

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `pnpm run check`  | Type-checks the project                        |
| `pnpm run lint`   | Checks formatting (Prettier) and code (ESLint) |
| `pnpm run format` | Fixes formatting                               |
| `pnpm run build`  | Makes a production build                       |
| `pnpm run verify` | Dates, check, lint and build in one go         |

Both `check` and `lint` must pass before you ask for a change to be merged. If the editor shows errors but these pass, restart the editor's servers. See [Troubleshooting](/team/reference/troubleshooting).

## Next

[Branches and deploys](/team/how-it-works/branches-and-deploys)
