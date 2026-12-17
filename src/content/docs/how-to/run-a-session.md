---
title: Run a polling session
description: What a mentor does before, during and after a club session that uses polls.
order: 3
level: beginner
volatility: medium
status: deprecated
published: true
assisted: true
related: [how-it-works/projector-screen, how-it-works/sign-in-and-privacy]
tags: [polls, sessions, sign-in]
icon: '🎬'
created: '2026-11-29'
updated: '2026-12-16'
revisions: 14
---

:::warning[This page is out of date]
Running a polling session no longer applies: polls, session codes and the projector screen were removed on 16 December 2026. This page is kept for the record.
:::

## Before the session

1. **Check the poll exists** in `src/content/polls/` for today's date and is live on the site. Polls are in git, so this happens before the day.
2. **Make the codes.** Log in to cms.carrickdojo.com, open **Polls**, and under **Generate session codes** use today's date. Use 30 member codes and 3 mentor codes, or as many as needed.
3. **Print the codes** and cut them into slips. Each ninja gets one member code.
4. Keep the **screen code** for the projector and the **mentor codes** for the mentors' laptops.

You can make codes before the day, but they only work on the session's own day.

## During the session

1. On the projector's computer, open club.carrickdojo.com/signin and sign in with the **screen code**. The screen shows how to sign in, with a QR code.
2. Ninjas sign in on their devices with their slip, vote, and see **Voted ✓**.
3. The screen shows how many have voted. While a poll is open it shows totals only, never who chose what.
4. In the last 2 minutes the screen shows **Last call!**.
5. When the poll closes, the results appear on the screen one by one.

## After the session

1. Press **Sign out** on the projector screen, so the next person to use that computer is not signed in.
2. Remind ninjas to press **I'm finished** on their devices. Anyone who forgets is signed out automatically after 10 minutes of not using the site.
3. Collect the slips. Codes stop working after the day and are deleted the next day.

## If something goes wrong

| Problem                      | What to do                                                  |
| ---------------------------- | ----------------------------------------------------------- |
| A code doesn't work          | Check it was typed right. Codes are not case-sensitive      |
| Nobody can sign in           | Check the Sessions table on the Polls page has today's date |
| The screen says Reconnecting | WordPress is slow. The screen keeps trying every 30 seconds |
| A slip is lost               | Spare member codes work the same, so give out an unused one |

For more, see [Troubleshooting](/docs/reference/troubleshooting).
