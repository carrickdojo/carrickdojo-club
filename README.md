# CarrickDojo Club Site

The website for the CarrickDojo coding club (CoderDojo, Carrick-on-Shannon), live at [club.carrickdojo.com](https://club.carrickdojo.com).

It shows our docs and runs polls at club sessions. Members sign in with a code from a slip, vote on questionnaires, and the mentors can show live results on the projector. **The site is for children, so privacy comes first.**

## Stack

SvelteKit 3, Svelte 5, Tailwind 4, mdsvex, TypeScript, deployed on Vercel. Content is written in Markdown. Polls are stored by the [CarrickDojo headless WordPress plugin](https://github.com/carrickdojo/carrickdojo-headless-wordpress-plugin) at cms.carrickdojo.com.

## Getting started

Run these in the project folder. This project uses **npm**.

```bash
npm install     # install the packages
npm run dev     # start the dev server at http://localhost:5173
```

| Command                                        | What it does                                  |
| ---------------------------------------------- | --------------------------------------------- |
| `npm run check`                                | Type-check the project                        |
| `npm run lint`                                 | Check formatting (Prettier) and ESLint        |
| `npm run format`                               | Fix formatting                                |
| `npm run build`                                | Production build                              |
| `npm run verify`                               | Dates, check, lint and build in one go        |
| `npm run docs:dates`                           | Fills in each docs page's dates and revisions |
| `npm run docs:new -- <section>/<name> "Title"` | Makes a new docs page                         |

Polls need a secret. Set `DOJO_POLLING_SECRET` (it must match the one on the Polls page in WordPress) in a `.env` file. Sign-in refuses to run without it.

## Secrets

Never commit passwords, keys or tokens. [gitleaks](https://github.com/gitleaks/gitleaks) scans every push on GitHub. To scan on your own computer before each commit, install gitleaks and run `npm run hooks:install`. See the docs page "Secrets scanning".

## Branches

Work on `dev`. `main` goes live, and a GitHub Action copies `main` to `prod`.

## Documentation

All content lives in `src/content/`, in a folder for each area. The docs are in `src/content/docs/` and are shown on the site at `/docs`. Each page is a Markdown file, with a `title`, `description`, `order` and `level` in its front matter. Start with `src/content/docs/start-here/welcome.md`.

Every change needs a docs update and a [changelog](src/content/docs/reference/changelog.md) entry.

## For AI agents

See [AGENTS.md](AGENTS.md).
