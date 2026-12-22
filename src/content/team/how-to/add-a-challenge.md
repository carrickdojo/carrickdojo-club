---
title: Add a terminal challenge
description: How to add a challenge or a set of challenges for the terminal simulator, and how the checks work.
order: 8
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [team/how-it-works/terminal-simulator, team/how-to/add-a-learn-page]
tags: [tooling, content]
icon: '🎯'
created: '2026-12-21'
updated: '2026-12-22'
revisions: 2
---

Challenges are small tasks beside the [terminal simulator](/team/how-it-works/terminal-simulator), such as "Make a folder called projects". They are data in `src/content/challenges.json`. You do not need to write code.

## 🧱 A set and its challenges

```json
{
	"id": "first-commands",
	"title": "First commands",
	"icon": "🎯",
	"intro": "Do each task in the terminal.",
	"challenges": [
		{
			"id": "mkdir-projects",
			"title": "Make a folder called projects in your home folder",
			"hint": "cd ~ takes you home. Then mkdir projects.",
			"check": { "type": "dir", "path": "/home/ninja/projects" }
		}
	]
}
```

Add a challenge to a set's `challenges` list, or add a new set. The order in the list is the order shown.

## ✅ The checks

| `type`    | Done when                                                  | Other fields                                  |
| --------- | ---------------------------------------------------------- | --------------------------------------------- |
| `ran`     | the command was typed (first word, or after `\|` `;` `&&`) | `command`                                     |
| `cwd`     | the ninja is in this folder                                | `path`                                        |
| `dir`     | this folder exists                                         | `path`                                        |
| `file`    | this file exists                                           | `path`, and optionally `contains` (some text) |
| `missing` | nothing exists at this path                                | `path`                                        |

Paths are full paths and start with `/`. The ninja's home is `/home/ninja`. A challenge stays ticked once done, even if the files change later.

A challenge can have `"requires": "<earlier challenge id>"`: it only counts once that one is done. Use this for `missing` checks, such as deleting a file, so they do not tick before the file was ever made.

## 🔎 Check it

1. `pnpm run check:content` stops on a mistake: an unknown check, a path that does not start with `/`, a repeated id, or a `requires` that is not earlier in the set.
2. Open `/terminal-simulator` and do the challenge yourself. Make sure the hint helps and the check does not tick too early or too late.

## 📍 Where sets show

`/terminal-simulator` shows the `first-commands` set. A lesson can show any set beside the terminal with `<TerminalWithChallenges set="first-commands" />` (in `src/lib/components/`). Ticks live only in the page for now; nothing is saved.

Achievements for finishing a set are planned. They will use the existing achievements file.
