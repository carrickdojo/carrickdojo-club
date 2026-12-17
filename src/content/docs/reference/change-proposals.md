---
title: Change proposals
description: One line on what this page is for.
order: 4
level: intermediate
volatility: medium
status: needs-review
published: true
tags: [polls, content]
icon: '💡'
created: '2026-11-24'
updated: '2026-11-30'
revisions: 17
---

## Proposal: quiz support for polls

### Problem

The polls system collects votes but can't run a quiz. The projector screen
doesn't show the questions while voting is open, and the results page can't
show which answer was correct. The results grid also doesn't fit on one screen
once a questionnaire has more than a few polls.

### Proposed change

1. **Correct answers:** a poll can have an optional `answer` in the `.md`
   front matter. It must match one of the options (or `yes`/`no`). The build
   fails if it doesn't, like the other front matter checks. Single-answer
   polls only for now; `answer` on a `multiple: true` poll is a build error.
2. **No leaks:** one helper in `polls.ts` removes `answer` from any
   questionnaire that isn't closed. Every loader that returns a questionnaire
   uses it, so answers only reach the browser after closing.
3. **Projector:** show the questions and options while the poll is open
   (the data is already available, so this is a template change).
4. **Results:** mark the correct option with a ✓ and "Correct" (not colour
   alone). Show the correct answer even when fewer than 5 people voted.
5. **Layout:** make the closing results fit the screen (see open question).

### Not included

- Per-person scores (the plugin deliberately never records how anyone voted).
- Stepping through questions under mentor control (needs shared state the
  plugin doesn't have).
- Multiple correct answers.

## Proposal: rename "docs" to "content" in the code

**Status: done on 2026-11-29.** The text below is kept as the record of the plan.

### Problem

`src/lib/docs.ts` started as the docs loader. It now also loads every content
collection (safeguarding, the charter, front page sections) and the review log.
The name, the `DocMeta` type and `DocBadges.svelte` all say "docs" for things
that are not docs, which will confuse the next person who reads the code.

### Proposed change

A rename only. No page, address or behaviour changes.

1. Rename `src/lib/docs.ts` to `src/lib/content.ts`, `DocMeta` to
   `ContentMeta`, and `DocBadges.svelte` to `ContentBadges.svelte`.
2. Update the ten files that import `#lib/docs.ts` (the docs, tag and health
   routes, the collection routes, the front page, and the badges component).
3. Keep everything the readers see:
   - `/docs` stays the address of the docs.
   - `src/content/docs/` stays where the docs live.
   - The `docs` export stays. It means "the docs only", next to
     `collectionPages()`, which means one collection's pages.
   - The `docs:dates` and `docs:new` scripts keep their names.
4. Document it: "Content collections" and the code standards mention the new
   file name, and the changelog gets a **Low** entry.
5. Check with `pnpm run verify`. Nothing should look different on the site.

### Optional follow-ups

These are suggestions, not part of the rename:

- One list of collections instead of registering each in three places
  (`collections.ts` and the two globs in `src/lib/collections.ts`).
- Replace the `[collection=collection]` param matcher with a plain
  `[collection]` route that returns "not found" for unknown names. Fixed
  routes such as `/docs` already win, so the matcher protects nothing.
- Move the docs onto the same collection system. This is not planned, and the
  docs would keep their sections and the `/docs` address.

### Not included

- Moving or renaming `src/content/docs/`.
- Changing any front matter, review log entry or URL.

## Proposal: one folder for each page, and a published setting

**Status: built and tested on 2026-11-29.** All content now lives in `src/content/<area>/`, with a hand-made route for each area. The text below is kept as the record of the plan.

### Problem

The content was in several places: a `collections.ts` list, two literal lists of folders in a loader, a route matcher, and a different shape for the docs. A page's pictures had nowhere to live. Unfinished safeguarding pages were hidden with `status: draft`, which also meant "not finished", and a page that was `needs-review` went live.

### Proposed change

1. All content is in `src/content/<area>/`, as Markdown files with their pictures beside them: `docs`, `safeguarding`, `home` and `charter`. The routes are made by hand, only for the areas in use, and each shows its Markdown. Every address stays the same.
2. A folder with a `section.ts` is a section. It holds the title, the description and the defaults for `approver`, `audience` and `requireReview`.
3. `published` is `false` unless a page says `true`. It replaces `status: draft`. Only a published page is on the live site, its text is left out of the live build, and a section can require a review before it can be published.
4. New settings: `approver`, `audience`, `menuTitle`, `image`, `imageAlt`, `source` and `license`.
5. Checks: no placeholders in a published page, a description for every picture, and no text from an unpublished page in the build output.

### Not included yet

- `gitleaks` with a hook and a workflow, and the personal data and picture metadata (EXIF) checks.
- The charter pages themselves.
- Pictures in pages: the folder is ready, but nothing resizes or optimises them yet.
