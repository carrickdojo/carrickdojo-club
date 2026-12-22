---
title: Terminal simulator
description: How the pretend Linux terminal works, what it can and cannot do, and how to add a command.
order: 10
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/typing, team/how-it-works/architecture]
tags: [tooling, privacy]
icon: '🖥️'
created: '2026-12-21'
updated: '2026-12-22'
revisions: 3
---

# 🖥️ Terminal simulator

The terminal simulator is a pretend Linux terminal at `/terminal-simulator`. Ninjas type real commands and see real-looking answers, with no risk to their computer. It is a **tool**, not a lesson: lessons can sit beside it later.

## 🔒 What it never does

- It has no server code and no database calls, so it costs nothing to run. The page is built once and cached.
- It never touches the real computer, the network or `eval`. The pretend files are a JSON object in memory.
- Output is plain text. It is never shown as HTML.
- Nothing is saved. Reloading the page gives the starter files again. (Saving for signed-in members is a later job.)

## 🧱 Where the code is

| What                                  | Where                                         |
| ------------------------------------- | --------------------------------------------- |
| The engine (no imports from the site) | `src/lib/terminal-simulator/`                 |
| The screen                            | `src/lib/components/TerminalSimulator.svelte` |
| The `nano` editor                     | `src/lib/components/TerminalEditor.svelte`    |
| The page                              | `src/routes/(public)/terminal-simulator/`     |

The engine is kept apart on purpose, so it can move to its own repository when the tools are split out. Its `README.md` lists the files and the limits.

## ⌨️ What ninjas can type

`pwd ls cd mkdir touch echo cat cp mv rm grep head tail wc find history clear help reset sudo apt nano`, pipes (`|`), `>` and `>>`, `&&` and `;`, `*` and `?`, `$HOME`, `!!`, Up and Down for history, Tab to finish names, Ctrl+L and Ctrl+C. Errors use the real Linux wording. `reset` brings back the starter files.

`sudo apt install|remove|update|upgrade|search|list|show` works on a small pretend list of packages: nano (already installed), cowsay, tree and neofetch. Without `sudo` the install fails with the real permission error. An uninstalled program says "not found, but can be installed with `sudo apt install ...`", as Ubuntu does. Nothing is downloaded.

`nano FILE` opens a simple editor inside the terminal. **Ctrl+O** saves, **Ctrl+X** leaves (buttons do the same on a phone). It is loaded only the first time someone opens it. `nano` must be the last command on the line.

## ➕ Add a command

1. Add a `Command` (name, summary, usage, `run`) to a file in `src/lib/terminal-simulator/commands/`.
2. List it in `commands/index.ts`. `help` and `--help` are made from the summary and usage.
3. To make a program that needs `apt install`, add it to `PACKAGES` in `commands/admin.ts` and give the command a `package`.
4. Use the real error wording. Keep to the limits in the README (files, line length, output lines).

## 🎯 Challenges

Beside the terminal are small tasks with hints, from `src/content/challenges.json` (see [Add a terminal challenge](/team/how-to/add-a-challenge)). The checks look at the files, the folder and the history in the simulator state (`src/lib/terminal-simulator/challenges.ts`), so the engine needs no extra code. A signed-in member's ticks are saved (the `challenge_done` table, see [Challenges](/team/how-to/add-a-python-challenge)), so they are still there next visit; a visitor's stay in the page.

## ♿ Keep it usable

The screen is a real text box with a label, the output is a live region for screen readers, and everything works with the keyboard. Keep it that way.

## 🧪 Tests

There is no test runner yet. The engine is plain functions, so it will be easy to test when Vitest is added to the site.
