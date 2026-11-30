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
updated: '2026-11-30'
revisions: 14
---

These steps assume Linux. Run each command in the folder shown.

## What you need

- **Git**, to get the code.
- **Node.js** and **npm**. This project uses **npm**, not pnpm or yarn. If your Node version is too old, `npm install` stops and tells you, because the project sets `engine-strict`.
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

`git switch dev` moves you to the `dev` branch, where all work happens. See [Branches and deploys](/docs/how-it-works/branches-and-deploys).

## Install and run

In the project folder:

```bash
npm install
npm run dev
```

`npm install` downloads the packages, and `npm run dev` starts the site at http://localhost:5173. Leave it running while you work. It reloads the page when you save a file.

If port 5173 is already in use by another project, Vite uses the next free port and prints it. Check which address it shows.

## Environment variables

You don't need any to browse the docs. To try polls you need `DOJO_POLLING_SECRET`, which must match the secret on the Polls page in WordPress. Ask the webmaster for it. The full list is in [Branches and deploys](/docs/how-it-works/branches-and-deploys).

## Check for secrets before you commit (optional)

We scan for secrets such as passwords and keys on GitHub. You can also scan on your own computer, so a secret is stopped before it is committed. It is a good habit, and you can skip it. The steps are in [Secrets scanning](/docs/standards/secrets-scanning): install gitleaks, then run `npm run hooks:install` once in the project folder.

## Check your work

| Command          | What it does                                   |
| ---------------- | ---------------------------------------------- |
| `npm run check`  | Type-checks the project                        |
| `npm run lint`   | Checks formatting (Prettier) and code (ESLint) |
| `npm run format` | Fixes formatting                               |
| `npm run build`  | Makes a production build                       |
| `npm run verify` | Dates, check, lint and build in one go         |

Both `check` and `lint` must pass before you ask for a change to be merged. If the editor shows errors but these pass, restart the editor's servers. See [Troubleshooting](/docs/reference/troubleshooting).

## Next

[Testing polls at home](/docs/getting-set-up/local-test-session)
