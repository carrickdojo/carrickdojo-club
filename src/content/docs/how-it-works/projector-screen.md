---
title: The projector screen
description: What the screen at /screen/polls shows, and how it works.
order: 7
level: intermediate
volatility: medium
status: deprecated
published: true
assisted: true
tags: [polls, sessions]
icon: '📽️'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 14
---

:::warning[This page is out of date]
The projector screen at `/screen/polls` was removed on 16 December 2026, together with the polls. This page is kept for the record, in case it comes back.
:::

The projector screen, at `/screen/polls`, shows the polls to the whole room. It is opened by signing in with the **screen code** (or a mentor code) on the projector's computer. Member codes are sent to `/polls` instead.

## What it shows

The screen picks one questionnaire for today's session: the open one closing soonest, otherwise the last one closed, otherwise the next one to open.

| State                | What is on screen                                                 |
| -------------------- | ----------------------------------------------------------------- |
| No questionnaire     | "No polls right now", and how to sign in                          |
| Upcoming             | The title, when it opens, and how to sign in                      |
| Open                 | "18 of 30 voted" with a bar, a countdown ring, and how to sign in |
| Open, last 2 minutes | The same, with **Last call!** and a warning colour on the ring    |
| Closed               | The results, one poll at a time, growing in one by one            |

"How to sign in" is a QR code plus the address, so ninjas can scan it from the room.

## How it works

- **Totals only.** While a poll is open the screen only gets the number signed in and the number voted. It never sees who chose what.
- **Refreshes every 30 seconds** by reloading its data, without reloading the page.
- **The server's clock.** The projector computer's clock may be wrong, so the countdown counts from the server's time.
- **Closing.** At closing time the screen waits three seconds, then asks for the results, so the server agrees that the poll is closed. It shows "Counting the votes…" until the results arrive.
- **Slow WordPress.** If the plugin is slow, the screen stays up, shows "Reconnecting…" and tries again on the next refresh.

## Design

- It uses the **night theme**, which suits a dark room.
- It respects **reduced motion**: bar animations are turned off if the computer asks for that.
- Nothing flashes.
- Text is large enough to read from the back of the room.

## Signing out

A small **Sign out** button sits in the bottom-left corner. Use it when the session is over, or the next person to use the projector computer would be signed in.

## The code

| File                                      | Job                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| `src/routes/screen/polls/+page.server.ts` | Picks the questionnaire, gets the counts and results, makes the QR code |
| `src/routes/screen/polls/+page.svelte`    | The page and its timers                                                 |
| `src/lib/components/CountdownRing.svelte` | The countdown ring                                                      |
| `src/lib/components/PollResults.svelte`   | The results bars, shared with `/polls/<name>`                           |

## Not built yet

Mentor controls on the laptop, such as closing a poll early and signing everyone out, are planned. For now mentor codes see the same screen.
