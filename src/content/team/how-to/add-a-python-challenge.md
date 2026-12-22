---
title: Challenges, saving and Python challenges
description: How challenges are saved, and how to add a Python challenge or a set of them, and how a program is checked.
order: 9
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related:
  [team/how-to/add-a-challenge, team/how-it-works/terminal-simulator, team/how-it-works/sandbox]
tags: [tooling, content]
icon: '🐍'
created: '2026-12-21'
updated: '2026-12-22'
revisions: 2
---

There are two kinds of challenge: **terminal** challenges (see [Add a terminal challenge](/team/how-to/add-a-challenge)) and **Python** challenges at `/python-challenges`. Both are data files, both are saved the same way, and finishing a set gives an achievement that counts towards the Leaving Certificate Computer Science outcomes in My stats.

## 💾 How they are saved

A signed-in member's finished challenges are rows in the `challenge_done` table (member, set id, challenge id, when). A finished challenge stays finished. A visitor can try everything, but nothing is kept. The table is removed with the account. Run `pnpm run db:migrate` once after adding it.

- **Terminal:** the site replays the member's commands on the server and checks them again before saving (`/api/terminal-badges`).
- **Python:** the program runs in the member's browser, so the site cannot check it again and takes the member's word (`/api/challenges`). It is only used to unlock a badge for that member, never to compare members.

## 🧱 A Python set and its challenges

In `src/content/python-challenges.json`:

```json
{
	"id": "python-first-steps",
	"title": "Python first steps",
	"icon": "🐍",
	"intro": "Write small programs that print, ask questions and do sums.",
	"challenges": [
		{
			"id": "greet",
			"title": "Greet by name",
			"task": "Ask for a name with input(). Print Hello, and the name. For Ada it prints: Hello, Ada!",
			"hint": "name = input() keeps the answer.",
			"starter": "# Ask for a name, then greet that person.\nname = input()\n",
			"tests": [
				{ "inputs": ["Ada"], "output": "Hello, Ada!" },
				{ "inputs": ["Sam"], "output": "Hello, Sam!" }
			],
			"uses": ["int"],
			"avoid": ["bin"]
		}
	]
}
```

`task` says exactly what to print, with an example, because the output has to match. `uses` and `avoid` are optional lists of words the program must or must not use (comments do not count).

## ✅ How a program is checked

Each test runs the program with its `inputs` as the answers to `input()`. Questions and answers are not shown (so only what the program prints is compared). Spaces at the end of a line and empty lines at the end are ignored; everything else must match exactly, including capital letters. Random numbers start from a fixed number, a test may take 10 seconds, and all tests must pass.

**Work out the expected output by running a correct solution**, not by hand. A challenge's starter must not pass its own tests.

## 🏅 The achievement

Add an achievement to `src/content/achievements.json` with `"auto": "python-set-<set id>"` and its `outcomes` (the Leaving Cert outcome tags, such as `lc-cs-2027:2.1`). The build stops if a set id is repeated (even across the terminal file), a test is not text, or an achievement names a set that does not exist.

## 🔎 Check it

1. `pnpm run check:content` stops on a mistake.
2. Open `/python-challenges`, solve the challenge, and press **Check my program**. Then press **Start again** and check the starter: it must fail.
