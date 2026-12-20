---
title: Typing practice
description: How the typing section works, covering lessons, what is saved and when, who can see it, and how to add lessons and achievements.
order: 9
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related:
  [team/how-it-works/accounts, team/how-it-works/sign-in-and-privacy, team/how-it-works/projects]
tags: [privacy, accessibility]
icon: '⌨️'
created: '2026-12-19'
updated: '2026-12-20'
revisions: 5
---

The **Typing** page (`/typing`, in the sidebar for signed-in members) is where ninjas learn and practise typing, from the home row to real HTML, CSS, JavaScript and Python. It also keeps personal stats, such as the keys a ninja misses most, which we use to teach how personal data works.

## Typing tests (being built)

The page is being rebuilt as a typing tool that looks and works like the pixel art and web page tools (one frame, a toolbar, full screen, help mode). The tests in place are **time** (random words, or quotes), **quote**, **poem** and **code**. The words test is gone, and zen and learn are hidden until they are designed.

- The toolbar picks the kind of test (time, quote, poem or code), the amount (15, 30, 60 or 120 seconds, or a short, medium or long quote), a poem or a kind of code from a list, the **language** of the text: English, Irish, French or Ukrainian. The keyboard each language is typed on is shown under the text. Three icon buttons sit at the left: **punctuation** and **numbers** (they change the random words only, so they are off when the text is fixed), and, in a time test, a **text** switch between random words and quotes.
- A **poem** test types a whole poem (any poem, or the one picked in the list). A **code** test types a snippet of HTML, CSS, JavaScript, Python or YAML (the language setting is ignored, code is the same for everyone). In both, press **Enter** at the end of each line (shown as a faint ⏎). In code the spaces at the start of the next line are put in for you and count as typed. The title and source are shown under the text.
- **Choose texts** (the list icon, with a dot when something is off) opens a panel to switch quote categories, individual poems and kinds of code on or off. The last one ticked in a group can't be switched off. The choice is kept **only in this browser** (`localStorage` key `typing:texts-off`) and never sent to the server.
- Every kind of test can be **saved**. A saved test is named by what it is: `time-30-ga`, `timeq-30-en` (a time test of quotes), `quote-2-fr` (1 short, 2 medium, 3 long), the poem's file name such as `en-poem-donne-the-flea`, or `code-python`. The server checks each one (a poem or code needs at least 30 correct key presses, a quote at least 20). In the stats, code is counted under "Code", not under a language.
- A **quote** test types one whole quote, as written, from the first quotation mark to the name at the end, and shows its source under the text. The quotes come from `src/content/typing-texts` through a build-time list (`virtual:typing-texts`, made by the `typingTexts` plugin in `vite.config.ts`). **Only published (reviewed) quotes are in the live site**, so a language with none says so. In `pnpm run dev` every quote is there. A time test made of quotes strings random quotes together.
- The ninja **types straight through**. A wrong letter is marked (red, wavy underline, so colour is not the only sign) but the cursor carries on, and **Backspace** takes letters back. **Esc** starts again.
- Speed counts only the letters that are right at the end. **Raw** speed counts everything typed. **Accuracy** counts every key pressed, so a mistake that is fixed later still counts.
- The typing goes into a real text box laid over the text, not into key presses. This lets the browser handle accents (fadas, French accents), dead keys, AltGr, Cyrillic and phone keyboards.
- The words are in `src/content/typing-words.json`, one list per language. The build checks that each list has at least 50 plain words. **The Irish, French and Ukrainian lists need a fluent reader to check them.** To add a word, add it to the list and open a pull request.
- At the end a **results screen** shows **wpm**, **acc** (accuracy), a chart, and a row of numbers: the test, raw speed, characters (right / wrong), consistency and time. The chart has a thick line for speed so far, a thin line for the speed in each second, and a ✖ on any second with a mistake. For screen readers it has a description and a hidden table with the same numbers. **Consistency** is 100 minus how much the per-second speed goes up and down, as a per cent of the average (it needs at least two seconds). **Try again** (or Enter or Esc) starts a new test.
- **Save this session** keeps the result in the member's stats (see below). **Try again** forgets it. After saving, the screen says so and shows any achievement it unlocked. Poems and code come in later steps, and the older lessons below are replaced as that happens.

## How a lesson works

- A lesson is a few short lines. The ninja types one character at a time.
- A wrong key counts as a **miss**, and the same character waits for the right key. Nothing is lost by missing, so there is no pressure.
- At the end the screen shows speed (words per minute, where a word is five characters), how many keys were right first time, and the keys that need practice.
- A lesson in progress is kept in the browser (`localStorage`), so reloading the page doesn't lose it. Pressing **Stop and forget this** clears it.

## What is saved, and when

**Nothing reaches the server unless the ninja presses Save.** Practising happens in the browser and costs the database nothing. If a ninja doesn't save, the lesson is forgotten and doesn't count toward stats or achievements.

When a ninja saves, we keep:

- the lesson (or, for a test, its name such as `time-15-ga`: the kind, the amount and the language), the date, how long it took, the speed and the accuracy. A test's speed counts only the letters that were right at the end, and accuracy counts every key pressed. We also keep its consistency, and whether punctuation and numbers were on. **The per-second chart is not saved**, so an old result shows totals, not the chart;
- for each key: how many times it was hit, missed, and the time it took;
- the **mix-ups**: the key that was wanted and the key that was pressed instead, with a count.

We **never** keep what was typed. Only the member can see their stats: mentors, Champions, Safeguarding Officers and the webmaster have no page that shows them, and no list of members' stats exists.

## The texts (poems, quotes and code)

The typing tool will type real texts, not random words. They are Markdown pages in `src/content/typing-texts/`, so the review system looks after them like any other content. **There is no public page for them**. The tool reads quotes, poems and code through the build-time list.

- A file is named `<language>-<kind>-<name>.md`, such as `en-poem-yeats-lake-isle-of-innisfree.md`. The language is `en`, `ga`, `fr` or `uk`, and the kind is `poem`, `quote` or `code`.
- The front matter has the usual page fields, plus `author`, `language`, `kind`, `citation` (where it comes from), `permission` (who allowed us to use it, such as "public domain (author died 1939)") and, for code, `code` (`html`, `css`, `javascript` or `python`). The text is the body of the file, with poems typed line by line. It must use only keyboard characters (a straight `'` and `"`, and `-`), and the build stops if it doesn't.
- A poem or quote is approved by a **translator** for its language (the role `translator-<language>`, given with `pnpm run roles:grant <email> translator-ga`). Code is approved by a mentor (`approver: mentor`). A Safeguarding Officer may review any of them. A text stays `published: false` until it is reviewed.
- **Code** files are `<en>-code-<category>.md` with `code: html|css|javascript|python|yaml` in the front matter. Each snippet is a `## Title` heading followed by a fenced code block, with spaces only (no tabs). The build checks that headings and blocks match.
- **Quotes** are grouped by category in one file each, such as `en-quote-computing.md`, with `topic` in the front matter and a default `permission`. Each quote is a block with a blank line between blocks: the exact line to type, `"Quote" - Name`, then a `Source:` line, and a `Permission:` line only when it differs from the file's default. The build checks every block. Adding a quote changes the file, so a translator reviews it again, and the review screen shows what changed.
- The poems so far are in the public domain. Add more by adding files, and add the permission to each.

## The member's controls

On **Your typing stats** (`/typing/stats`) a member can:

- see tiles for their best and usual speed, accuracy, days in a row, saved sessions and time practising; a chart of the speed of their recent sessions (`TypingProgress.svelte`, with a hidden table for screen readers) and how the last 5 compare with the 5 before; the keys to practise and the slowest keys drawn as key caps (with a number and a bar, so colour is never the only sign); their mix-ups (the key wanted, then the key pressed); their best for each test; how many sessions in each language; and a table of saved sessions. All of it is worked out from the totals row and the page of 20 sessions, so it adds no database reads, and "improvement" only looks at the 20 newest sessions;
- **delete** any one saved session (the totals are worked out again from the rest);
- **download** everything as JSON, or the sessions as a spreadsheet (CSV);
- **delete all** their typing stats. The box must be ticked first.

Everything is also deleted with the member's account. Achievements that were earned stay with the member's other achievements.

## Display and accessibility settings

The settings are kept in the browser only (not in the database), so they cost nothing and nothing about them is stored on the server.

- Text size, space between letters and lines, a same-width font (good for code), and a high contrast option.
- The speed is **hidden while typing** unless the member turns it on, so there is no time pressure. There is no timer to beat.
- Nothing moves or flashes, and nothing is shown by colour alone: the next character has an underline, and a miss is also said in words.
- The typing area is a normal focusable box. Tab goes in and out, so there is no keyboard trap. Screen readers hear each line once, not every letter, and a setting lets them hear each miss.
- AltGr works, so characters such as `€` and accented letters on an Irish keyboard are not blocked.

More is planned: an on-screen keyboard with finger colours, a dyslexia-friendly font, sound and haptics (off by default), and saving the settings to the account so they follow a ninja from one device to another.

## Achievements

Typing has five achievements in `src/content/achievements.json`, given by the site itself (`auto`) when a session is saved:

| Trigger           | Achievement        | When                                                            |
| ----------------- | ------------------ | --------------------------------------------------------------- |
| `typing-first`    | First keys         | The first saved session                                         |
| `typing-accurate` | Sharp fingers      | A session with at least 95% right                               |
| `typing-improved` | Getting better     | Beating your own best speed on a lesson, with 90% or more right |
| `typing-streak`   | Three days running | A saved session on three days in a row (Irish time)             |
| `typing-code`     | Code typist        | A finished lesson in a code track                               |

They reward care and improvement, not only speed. Because only saved sessions count, a ninja chooses whether to be counted.

## What is stored

Two tables, made by `pnpm run db:migrate`:

| Table            | Holds                                                                                                                                                                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typing_session` | One row for each saved session: the lesson (for a test, its name such as `time-15-ga`, with track `test` and level `0`), time, characters, misses, speed, accuracy, and the per-key numbers, mix-ups, consistency and settings (JSON, at most 16 KB) |
| `typing_summary` | One small row for each member with their totals, bests, streak, and per-key and mix-up counts, so the stats page needs one read                                                                                                                      |

Both are deleted with the member's account. A member can keep **500** saved sessions.

## Keeping the database quiet

- Practising makes **no** database calls.
- Saving is one short transaction: one read (the totals) and two writes (the session and the new totals), plus a write for each achievement unlocked.
- The stats page reads the one totals row and one page of 20 sessions. Older sessions load only when asked for.
- Deleting one session works the totals out again from the rest, which is rare.
- The sessions page and the settings do not poll or update live.

## For developers

- **Lessons** are in `src/content/typing.json`: tracks (with `code: true` for code tracks) and lessons (an ID, a title, a track, a level from 1 to 3, and up to 12 lines of up to 60 plain keyboard characters). The build stops if the file is wrong (`scripts/check-content.mjs`). To add a lesson, add an entry through git, like a course page, and the webmaster approves it.
- **The rules** for scoring, checking a saved session and working out totals are in `src/lib/typing.ts`. The browser and the server both use it, so it holds no secrets. The server checks every saved session again (`cleanSession`): the lesson must exist and be finished, and the counts must add up. The speed and accuracy are worked out by the server, never taken from the browser.
- **The database code** is `src/lib/server/typing.ts`. Never query the typing tables from a page. Only the signed-in member's own rows are ever read.
- **The screen** is `src/lib/components/TypingPractice.svelte`. The browser notes are in `src/lib/typing-storage.ts`. The pages are in `src/routes/(member)/typing/`.
- To add an achievement, add an entry to `achievements.json` with `auto` set to a trigger, and add the rule to `triggersFor` in `src/lib/typing.ts`.

## Still to do

- The Safeguarding Officer should confirm this plan: it keeps personal data about children (not sensitive, but personal).
- How long to keep old sessions (a suggestion is about 12 months, then monthly summaries).
- More lessons and levels, more achievements, games, and an on-screen keyboard.
