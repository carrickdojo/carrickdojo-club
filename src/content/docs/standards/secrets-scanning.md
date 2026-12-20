---
title: Secrets scanning
description: How gitleaks stops passwords, keys and tokens reaching GitHub, and what to do if it finds one.
order: 3
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [docs/standards/privacy-for-kids, docs/standards/code-standards]
tags: [tooling, privacy]
icon: '🔐'
created: '2026-11-29'
updated: '2026-12-20'
revisions: 5
---

A **secret** is anything that gives access to something: a password, an API key, a token, the database address, the sign-in secret. If a secret is committed to our repository, anyone can read it, because the repository is public. So we scan for secrets in two places, using a free tool called **gitleaks**.

## The two layers

| Where                | When                                                  | What happens                                        |
| -------------------- | ----------------------------------------------------- | --------------------------------------------------- |
| Your laptop          | Before every `git commit`                             | The commit is stopped if it contains a secret       |
| GitHub (the Actions) | Every push to `dev` or `main`, and every pull request | The run fails and shows which file and rule matched |

The laptop check is quick and catches a secret before it is ever saved in git. The GitHub check is the safety net for anyone who hasn't set up the laptop check. The settings for both are in `.gitleaks.toml`.

## Set up the laptop check

Run these once. The commands assume Linux.

1. Download gitleaks from [the releases page](https://github.com/gitleaks/gitleaks/releases/latest). Pick the Linux x64 `.tar.gz` file.
2. In the folder you downloaded it to, run `tar -xzf <the file you downloaded> gitleaks`. This unpacks the program.
3. In the same folder, run `sudo install -m 755 gitleaks /usr/local/bin/gitleaks`. This puts it where your computer can find it.
4. Run `gitleaks version` to check it works.
5. In the project folder, run `pnpm run hooks:install`. This tells git to use the checks in `scripts/hooks`.

If gitleaks isn't installed, the hook says so and lets the commit through. The GitHub check still runs after you push.

## If gitleaks finds a secret

Don't just delete the line and commit again. Git keeps every old version, so the secret is still in the history, and in our case anyone can read it.

1. **Treat the secret as stolen.** Change the password or make a new key or token, and stop using the old one.
2. Remove the secret from the file and put it somewhere safe, such as `.env`, which git ignores. See [Privacy for kids](/docs/standards/privacy-for-kids).
3. Tell the webmaster, who will decide whether the history needs cleaning.

## If it is a false alarm

Sometimes gitleaks flags something harmless, such as an example value in the docs. Check it really is harmless first. Then you can either:

- Add the comment `gitleaks:allow` to the end of that line, or
- Add an allowlist entry to `.gitleaks.toml`. Ask the webmaster, so the change is reviewed.

Skipping the check with `git commit --no-verify` is possible but please don't. The GitHub check will still fail.

## The licence

GitHub's gitleaks action needs a free licence key for an organisation. It is saved in the repository as the secret `GITLEAKS_LICENSE`. Never put the key in the code.
