---
title: Privacy for kids
description: The privacy rules for a site used by children, and how the code follows them.
order: 2
level: beginner
volatility: low
status: needs-review
published: true
assisted: true
related: [docs/how-it-works/sign-in-and-privacy, docs/standards/code-standards]
tags: [privacy]
icon: '🔒'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 15
---

Our members are children. Privacy comes before every feature. If a feature can't be built safely, we don't build it.

## The rules

| Rule                                       | How the site does it                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| Collect as little as possible              | Nothing without an account. An account holds a name, an email and a hashed password |
| Accounts only open when we are ready       | Email accounts are off on the live site until the Safeguarding Officer has agreed   |
| Nothing lasts longer than it must          | How long accounts are kept is still to be decided                                   |
| One child's page is never shown to another | Personal pages are sent with `Cache-Control: private, no-store`                     |
| Secrets stay on the server                 | The database address and sign-in secret are only used in `src/lib/server/`          |
| Logs never hold personal details           | No names, emails, passwords or cookies are logged                                   |

## When you build something new

Ask these questions first:

1. Does it collect anything about a child, even a first name? If yes, stop and ask the webmaster.
2. Could someone work out something private about a particular child?
3. Could one child see another child's information on a shared laptop?
4. How long is it kept, and when is it deleted?
5. Does it send anything to a company outside the club?

If you aren't sure about any answer, ask before you build.

## The code

The details are in [Sign-in and privacy](/docs/how-it-works/sign-in-and-privacy). The rules for writing code are in [Code standards](/docs/standards/code-standards).
