# CarrickDojo Club Site

The website for the CarrickDojo coding club (CoderDojo, Carrick-on-Shannon), live at [club.carrickdojo.com](https://club.carrickdojo.com).

It shows our docs, courses, safeguarding pages and charter. Email accounts are built but switched off on the live site. **The site is for children, so privacy comes first.**

## Stack

SvelteKit 3, Svelte 5, Tailwind 4, mdsvex, TypeScript, deployed on Vercel. Content is written in Markdown. Email accounts use [Better Auth](https://www.better-auth.com) with a Neon Postgres database in the EU.

## Getting started

Run these in the project folder. This project uses **pnpm**.

```bash
pnpm install     # install the packages
pnpm run dev     # start the dev server at http://localhost:5173
```

| Command                                         | What it does                                  |
| ----------------------------------------------- | --------------------------------------------- |
| `pnpm run check`                                | Type-check the project                        |
| `pnpm run lint`                                 | Check formatting (Prettier) and ESLint        |
| `pnpm run format`                               | Fix formatting                                |
| `pnpm run build`                                | Production build                              |
| `pnpm run verify`                               | Dates, check, lint and build in one go        |
| `pnpm run docs:dates`                           | Fills in each docs page's dates and revisions |
| `pnpm run docs:new -- <section>/<name> "Title"` | Makes a new docs page                         |

To try email accounts, put `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env.local`, then make the tables (`pnpm run auth:migrate`, then `pnpm run db:migrate`). See the docs page "Accounts and email sign-in". Without them the account pages show "not found" and the rest of the site works.

## Secrets

Never commit passwords, keys or tokens. [gitleaks](https://github.com/gitleaks/gitleaks) scans every push on GitHub. To scan on your own computer before each commit, install gitleaks and run `pnpm run hooks:install`. See the docs page "Secrets scanning".

## Branches

Work on `dev`. `main` goes live, and a GitHub Action copies `main` to `prod`.

## Documentation

All content lives in `src/content/`, in a folder for each area. The docs are in `src/content/docs/` and are shown on the site at `/docs`. Each page is a Markdown file, with a `title`, `description`, `order` and `level` in its front matter. Start with `src/content/docs/start-here/welcome.md`.

Every change needs a docs update and a [changelog](src/content/docs/reference/changelog.md) entry.

## For AI agents

See [AGENTS.md](AGENTS.md).
