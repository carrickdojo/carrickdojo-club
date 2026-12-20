---
title: Running members' code safely
description: How the sandbox keeps the site safe when it runs code that members write, and how to check it.
order: 8
level: advanced
volatility: medium
status: needs-review
published: true
assisted: true
related: [docs/how-it-works/architecture, docs/how-it-works/sign-in-and-privacy]
tags: [privacy]
icon: '📦'
created: '2026-12-18'
updated: '2026-12-20'
revisions: 5
---

Some tools let members write code that runs in the browser, such as a web page with CSS and JavaScript. That code is written by children, and it runs in the browser of whoever opens it, perhaps a mentor who is signed in. The sandbox makes sure it can only do what a small project needs and nothing else.

## How it works

The code runs inside `SandboxFrame.svelte`, which has three layers:

1. **A sandboxed iframe.** It has `sandbox="allow-scripts"` and no `allow-same-origin`, so the code runs in a throwaway origin of its own. It cannot read the site's cookies or storage, call the site as the signed-in member, or touch the page around it. There are no forms, popups or navigation of the main page.
2. **A Content Security Policy** (a rule the browser enforces) is the first thing in the frame's page: `default-src 'none'`. The code cannot make any network request, so it cannot send anything anywhere. Only its own inline scripts and styles run, and sounds must be inside the code itself (`data:` or `blob:`). Fonts may be inside the code too, or come from this site's own `/fonts` folder (the address the site is running on, set in `src/lib/fonts.ts`). Pictures may also come from our image library address (`host` in `src/content/images.json`, `https://images.carrickdojo.com`) and from nowhere else, so a picture from any other address simply does not load. Loading a library picture is a normal web request to our image host (Cloudflare R2), which sees the viewer's IP address like any web server does. No cookies or account details are sent. `eval` is blocked too.
3. **Messages only.** The only way out is `postMessage`, which carries what the code printed with `console.log` and its errors. The page checks that a message came from its own frame, keeps only plain text lines, and cuts each line to 2000 letters.

A project can be at most 256 KB, and Run refuses anything bigger. **Stop** removes the frame at once.

## Check it

Open **Projects → sandbox check** at `/projects/sandbox-test` (signed in). Press **Run**. The test code tries to read cookies and storage, reach the page around it, open a window, and talk to the club site, the internet and a web socket. Every line should say **PASS**. Run it after any change to `src/lib/sandbox.ts` or `SandboxFrame.svelte`, and in each browser the club uses. You can change the code in the box to try other things.

## What it does not stop

- **An endless loop** such as `while (true) {}` can freeze the tab, because the frame may share a process with the page. Press **Stop**, or close the tab. Tools that run Python will run it in a Web Worker, which can be ended.
- **Annoying output**, such as a flashing page or a lot of console lines. The page keeps only the last 200 lines.

## A later step

Serving the frames from a second subdomain, such as `run.carrickdojo.com`, would add another wall (a separate origin that browsers may also give its own process). It is not needed for safety today, and needs a DNS record and a second Vercel domain.

## For developers

- Always use `SandboxFrame`. Never put a member's code in an `<iframe>` or `{@html}` yourself.
- Never add `allow-same-origin`, `allow-top-navigation`, `allow-forms`, `allow-popups` or `allow-modals` to the sandbox attribute.
- Loosening the policy in `src/lib/sandbox.ts` (for example, to let Python load its files) needs the Safeguarding Officer's review and a new run of the sandbox check.
