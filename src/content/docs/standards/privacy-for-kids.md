---
title: Privacy for kids
description: The privacy rules for a site used by children, and how the code follows them.
order: 2
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [how-it-works/sign-in-and-privacy, standards/code-standards]
tags: [privacy]
icon: '🔒'
created: '2026-11-29'
updated: '2026-11-29'
revisions: 11
---

Our members are children. Privacy comes before every feature. If a feature can't be built safely, we don't build it.

## The rules

| Rule                                       | How the site does it                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| Collect as little as possible              | No accounts. A ninja signs in with a code on a slip                                    |
| Votes are anonymous                        | A vote carries no code. Nobody can tell how someone voted                              |
| Totals only while a poll is open           | The projector screen and mentors see counts, never choices                             |
| Small groups stay hidden                   | With too few votes, only the total is shown                                            |
| Nothing lasts longer than it must          | Codes, sign-ins and session data are deleted the day after the session                 |
| Shared laptops stay safe                   | The sign-in ends after 10 minutes idle and the **I'm finished** button ends it at once |
| One child's page is never shown to another | Personal pages are sent with `Cache-Control: private, no-store`                        |
| Secrets stay on the server                 | The polling secret is only used in `src/lib/server/`                                   |
| Logs never hold personal details           | No codes, tokens or answers are logged                                                 |

## When you build something new

Ask these questions first:

1. Does it collect anything about a child, even a first name? If yes, stop and ask the webmaster.
2. Could someone work out how a particular child voted or answered?
3. Could one child see another child's information on a shared laptop?
4. How long is it kept, and when is it deleted?
5. Does it send anything to a company outside the club?

If you aren't sure about any answer, ask before you build.

## The code

The details are in [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy). The rules for writing code are in [Code standards](/docs/standards/code-standards).
