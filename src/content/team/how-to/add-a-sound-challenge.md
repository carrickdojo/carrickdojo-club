---
title: Add a sound challenge
description: How to add a set of sound challenges, what a check can test, and how it earns an achievement.
order: 10
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [team/how-it-works/sound-tools, team/how-to/add-a-python-challenge]
tags: [tooling, content]
icon: '🔊'
created: '2026-12-22'
updated: '2026-12-23'
revisions: 3
---

Sound challenges are at `/sound-challenges`. They are saved like the others (see [Challenges, saving and Python challenges](/team/how-to/add-a-python-challenge)): a signed-in member's ticks are rows in `challenge_done`, and the check runs in the browser, so `/api/challenges` takes the member's word.

## 🧱 A set

In `src/content/sound-challenges.json`, each set has an `id`, a `title`, an `icon`, an `intro`, a `tool` (`"effect"` for the effect maker, `"lab"` for the sound lab, `"beat"` for the beat maker, `"song"` for Song Maker) and its `challenges`. Each challenge has an `id`, `title`, `task`, `hint`, `where` (which sliders to use, shown as **Where to look**), `learned` (one plain sentence shown as **What you learned** when it passes) and a list of `checks`. Every check has a `message`: what to tell the member when it fails. All checks must pass.

## ✅ What a check can test

- `{ "what": "number", "of": "seconds", "min": 0.1, "max": 0.5 }`: a number is in range. For the **effect** tool, `of` is any recipe name (see `sound-effect.ts`) or `seconds`. For the **lab**, it is `shape`, `frequency`, `volume`, `speed`, `seconds`, `heardFrequency` or `heardSeconds` (what the speaker really does after speed is applied).
- `{ "what": "one-of", "of": "shape", "is": ["square"] }`: a choice is one of a list (a number for the effect maker's wave shapes, a name such as `"square"` for the lab).
- `{ "what": "drum-on", "drum": "kick", "steps": [0, 4, 8, 12], "only": true }`: a drum is switched on at those steps (0 is the first of the 16 squares) of the first pattern. `only` is optional; with it the drum must be off everywhere else. Beat tool only, and `drum` must be a drum ID from `instruments.json`.
- `{ "what": "lane-clip", "lane": "instrument", "bars": [2], "empty": [0, 1] }`: one lane of that kind (`"drums"` or `"instrument"`) has notes in every listed bar (0 is the first bar) and none in the `empty` bars. Song tool only.
- For the song tool, a `number` check can name `tempo`, `swing`, `bars`, `instrumentLanes`, `activeLanes` (lanes with notes on the timeline), `filledBars` (bars where any lane plays), `reuse` (the most bars of one lane with exactly the same notes: a copied bar) and `notes`. Every song challenge starts from an empty song.
- For the **beat** tool, a `number` check's `of` is `tempo`, `swing`, `tracks`, `patterns`, `song` (how many patterns are in the song order), `notes` (squares on in the note rows) or `hits` (squares on in all rows). The member always starts from an empty grid.
- `{ "what": "rises" }` or `{ "what": "falls" }`: the pitch goes up or down while the sound plays (effect tool).

## 🏅 The achievement

Add one to `src/content/achievements.json` with `"auto": "sound-set-<set id>"` and its `outcomes`. The build stops if a set id is repeated (across terminal, Python and sound files), a check is not understood, or an achievement names a set that does not exist.

## 🔎 Check it

1. `pnpm run check:content` stops on a mistake.
2. Open `/sound-challenges`, make the sound, press **Check my sound**. Then press **Start again**: the starting sound must fail.
