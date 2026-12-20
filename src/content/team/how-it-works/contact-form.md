---
title: The contact form
description: How the public Contact us page sends email, where each topic goes, and how it keeps sensitive details out.
order: 9
level: intermediate
volatility: low
status: needs-review
published: true
assisted: true
related: [team/how-it-works/sign-in-and-privacy, team/how-it-works/architecture]
tags: [privacy]
icon: '✉️'
created: '2026-12-18'
updated: '2026-12-20'
revisions: 1
---

The **Contact us** page is at `/contact`. Anyone can use it, and it needs no account. It sends an email through Resend (the same way as the other emails from the site) and then forgets the message.

## Where a message goes

The visitor picks a topic from a row of icon tiles (really radio buttons, so the keyboard works). The boxes for that topic appear once one is chosen, so the form needs JavaScript. A link such as `/contact?topic=volunteering` starts with that topic chosen (the ids are in `src/lib/contact.ts`). The topic decides the inbox:

| Topic                                                                                 | Goes to                        |
| ------------------------------------------------------------------------------------- | ------------------------------ |
| A question, Joining the Dojo, Volunteering or mentoring, A suggestion, Something else | `hello@carrickdojo.com`        |
| A problem with this website                                                           | `webmaster@carrickdojo.com`    |
| Safeguarding: please contact me                                                       | `safeguarding@carrickdojo.com` |

The topics and the addresses are in `src/lib/contact.ts` and `src/lib/server/contact.ts`. The email is plain text, comes from our verified address (`EMAIL_FROM`), and has the sender's email as its Reply-To, so replying answers them.

## What it asks, and why

- A first name (optional), an email address or a phone number (at least one), and an optional best time to call. We are happy to phone people, so we would rather not read long messages.
- A **short note**, at most 300 characters, and a tick box saying that there are no sensitive details. The page says plainly: please don't put any sensitive details here (including ninja details).
- The **Safeguarding** topic has **no note at all**. It only asks how to reach the person. The Safeguarding Officer contacts them. The page shows "If a child is in immediate danger, call 999 or 112".

## Keeping it safe

- **Nothing is saved.** The message is only an email. The server never logs what a visitor wrote.
- **Robots:** a hidden box that only a robot fills in, and a minimum of four seconds between the page being made and the form being sent.
- **Too many messages:** one visitor can send 5 an hour, or 2 safeguarding messages a day. The site keeps a scrambled code of the visitor's address (never the address) in the `contact_attempt` table, and deletes rows older than a day. If the database can't be reached, the form still works.
- **No email set up:** without `RESEND_API_KEY` the page shows the `hello@` address instead of the form.

## If a sensitive email arrives anyway

Whoever reads the mailbox should delete it, phone the person if they left a number, and remind them that we talk about these things by phone. Resend also keeps a copy of sent emails in its dashboard, so check how long it does that.
