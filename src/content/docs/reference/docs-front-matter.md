---
title: Docs front matter
description: Every setting you can put at the top of a docs page, with its default.
order: 5
level: intermediate
volatility: medium
status: needs-review
assisted: true
related: [how-to/add-a-docs-page, how-to/review-a-docs-page]
tags: [content]
icon: '📋'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 5
---

The front matter is the block between the two `---` lines at the top of a docs page. Only `title` is needed. Everything else has a good default. The build checks all of it and reports mistakes.

## The settings

| Setting       | What it is                                                             | Default        |
| ------------- | ---------------------------------------------------------------------- | -------------- |
| `title`       | The page title. **Required**                                           |                |
| `description` | One line saying what the page is for                                   | none           |
| `order`       | Sorts the page inside its section. Lower comes first                   | `99`           |
| `level`       | `beginner`, `intermediate` or `advanced`                               | none           |
| `volatility`  | How quickly the page goes out of date: `low`, `medium` or `high`       | `medium`       |
| `status`      | `draft`, `needs-review`, `reviewed` or `deprecated`                    | `needs-review` |
| `tags`        | A list of tags from `src/content/docs/tags.ts`                         | none           |
| `icon`        | One emoji shown with the page                                          | none           |
| `tracks`      | The tool the page is written against. See `src/content/docs/tracks.ts` | none           |
| `appliesTo`   | The version of that tool, as `'major.minor'` such as `'3.4'`, quoted   | none           |
| `assisted`    | `true` if AI helped write the page                                     | `false`        |
| `related`     | A list of other pages to link to, as slugs like `how-it-works/polls`   | none           |
| `replacedBy`  | For a `deprecated` page: the slug of the page that replaces it         | none           |
| `created`     | The date the page was created. Filled in for you                       | from git       |
| `updated`     | The date the page last changed. Filled in for you                      | from git       |
| `revisions`   | How many times the page has changed. Filled in for you                 | from git       |

## Dates

Never type `created`, `updated` or `revisions`. Run `npm run docs:dates` before you commit and it works them out from git. `revisions` counts the commits that changed the page, plus one for changes you haven't committed yet. See [Add a docs page](/docs/how-to/add-a-docs-page).

## Status

- **draft**: not finished.
- **needs-review**: finished, but no person has checked it yet. This is the default.
- **reviewed**: a mentor checked it and logged the review. See [Review a docs page](/docs/how-to/review-a-docs-page).
- **deprecated**: out of date. Set `replacedBy` to point readers at the new page.

## Badges

Every page shows badges under its title: its status and its tags. A tag badge links to a page that lists every page with that tag. All the tags are at [Tags](/docs/tags). More appear when they apply:

- **Trusted by a mentor**: a mentor's review passed. It shows the date of that review, never a name.
- **Freshness**: 🌱 fresh, 🍂 due for review within 30 days, or 🥀 overdue. How long a review stays fresh depends on `volatility`, so a page about something that changes often goes stale sooner.
- **Checked by a ninja**: the latest review in the log was by a ninja.
- **Written for a tool version**: the tool in use has moved to a different `major.minor` from `appliesTo`.
- **AI helped write this**: `assisted` is `true`.

A warning badge is orange. A page that isn't `reviewed` also gets one, because no person has checked it yet.

## Staying up to date

- **`volatility`** decides how long a review stays fresh: 12 months for `low`, 6 for `medium`, 3 for `high`.
- **`tracks` and `appliesTo`** are for pages about a tool whose version changes, such as SvelteKit. When the version in use moves to a different `major.minor`, the build prints a warning and the page shows a badge, so someone checks it.

## An example

```md
---
title: Add a poll
description: Step by step, how to add a questionnaire for a session.
order: 1
level: beginner
volatility: medium
status: reviewed
assisted: true
tracks: sveltekit
appliesTo: '3.4'
related: [how-it-works/polls, how-it-works/sessions]
tags: [polls, content]
icon: '➕'
---
```

## What happens when something is wrong

- A mistake in the settings above, such as a misspelt tag or a bad `level`, **stops the build** with a message naming the page.
- A link to a page that doesn't exist (`related`, `replacedBy`), a bad date or a version that has moved on only **warns**. The build carries on.
