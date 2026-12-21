---
title: Running members' code safely
description: How the sandbox keeps the site safe when it runs code that members write, and how to check it.
order: 8
level: advanced
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/architecture, team/how-it-works/sign-in-and-privacy]
tags: [privacy]
icon: '📦'
created: '2026-12-18'
updated: '2026-12-20'
revisions: 7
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

- **An endless loop** such as `while (true) {}` can freeze the tab, because the frame may share a process with the page. Press **Stop**, or close the tab. The Python tool runs Python in a Web Worker, which is ended along with its frame.
- **Annoying output**, such as a flashing page or a lot of console lines. The page keeps only the last 200 lines.

## Python

The Python tool (a project of kind `python`) runs members' Python in the browser with [Pyodide](https://pyodide.org) (Python compiled to WebAssembly, MPL-2.0 licence). It uses the same walls as above, with one change to the policy, which is built in `src/lib/python.ts` (`policy()`), because Python has to load its own files.

- **The runtime is ours.** `scripts/copy-pyodide.mjs` copies the Pyodide files (about 13 MB) from `node_modules` into `static/pyodide/<version>/` before `pnpm run dev` and `pnpm run build`. They are not kept in git. They are served from the club's own address, with a CORS header, because the sandboxed frame has no origin of its own. Nothing is fetched from anyone else's server. `PYODIDE_VERSION` in `src/lib/python.ts` must match the installed package, or the script stops.
- **The policy** is `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' <base>; connect-src <base>; worker-src blob:` (plus no forms and no `<base>`), where `<base>` is the `/pyodide/<version>/` folder. So the code may fetch only Pyodide's own files. `eval` stays blocked (`wasm-unsafe-eval` allows only WebAssembly). The frame is hidden and has no member code in its page: the code is sent in by `postMessage`.
- **A worker runs it.** The frame starts a Web Worker from a blob, which keeps the frame's policy. The frame stays alive between runs so that Run is quick after the first time (the first run downloads about 13 MB, then the browser keeps it). **Stop**, a run longer than 20 seconds (the clock does not count while the program waits for an answer), or too much output destroys the frame, so an endless loop cannot freeze the page.
- **`input()` replays.** A browser worker cannot pause to wait for typing (the ways to do it need special headers that a sandboxed frame cannot use). So when the program asks a question, it stops, the page shows an answer box, and the program is run again from the top with all the answers so far. Output already shown is skipped, and `random` starts from the same number each time, so a program prints the same thing twice. Because of this, a program that depends on the clock, or changes something outside itself, may behave differently on the repeat. This is fine for beginner programs and is the main limit to know about.
- **Challenges** check a program with the same frame: each test runs it with fixed answers in a "quiet" mode (`quiet` in the job; `input()` then shows neither question nor answer), with the random numbers fixed, and the printed text is compared with the expected text. Nothing new can leave the frame. See [Add a Python challenge](/team/how-to/add-a-python-challenge).
- **Limits.** 256 KB of code; 200,000 letters of output; 200 answers of up to 1000 letters each. Python errors are shown with the line number and a plain hint (`describeError` in `src/lib/python.ts`).
- **What it cannot do.** There is no internet, no files, and no packages beyond Python's standard library. Tested: `fetch`, a synchronous request and `importScripts` to another address all fail.

Check it after any change to `src/lib/python.ts`, `python-runner.ts` or `PythonFrame.svelte`, and in each browser the club uses (Firefox in particular): run `import js` then `js.fetch("https://example.com")` and confirm the request never leaves (the browser console shows a Content Security Policy error), and run an endless `while True: pass` loop and check that Stop works.

## A later step

A separate subdomain such as `lab.carrickdojo.com` for the code tools is planned, so a browser can give them their own process and cookies. Serving the frames from a second subdomain, such as `run.carrickdojo.com`, would add another wall (a separate origin that browsers may also give its own process). It is not needed for safety today, and needs a DNS record and a second Vercel domain.

## For developers

- Always use `SandboxFrame`. Never put a member's code in an `<iframe>` or `{@html}` yourself.
- Never add `allow-same-origin`, `allow-top-navigation`, `allow-forms`, `allow-popups` or `allow-modals` to the sandbox attribute.
- Loosening the policy in `src/lib/sandbox.ts` needs the Safeguarding Officer's review and a new run of the sandbox check. The Python tool has a policy of its own (below), which needs the same review.
