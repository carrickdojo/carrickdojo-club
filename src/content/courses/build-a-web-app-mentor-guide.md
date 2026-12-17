---
title: Web App mentor guide
menuTitle: Mentor guide
description: How to run the Build a Web App course, with the set-up before Week 1 and what mentors and ninjas do in each 10-minute block.
order: 3
volatility: medium
published: true
status: reviewed
assisted: false
audience: mentor
icon: '🧑‍🏫'
created: '2026-12-16'
updated: '2026-12-16'
revisions: 2
---

## The aim

Let ninjas build more real-world projects and move on from Scratch to other game development options. It is a deep-end course: four weeks, 40 minutes each, in four 10-minute blocks, for four or five ninjas.

## Equipment and accounts

- Dojo laptops (already set up) and live USB distros. Ninjas can use their own laptops if they can install VSCode or VSCodium, Git and Node.js.
- Chromebooks won't work, and neither will some ninja laptops.
- Ninjas under 13, or without an account, use the shared Ninja GitHub accounts. Ninjas aged 13 or older are encouraged to make their own GitHub account, because they can't commit without one.
- Git connects to GitHub over SSH, from the Source Control panel in VSCode or VSCodium. Mentors set up the keys before Week 1.

## How a change reaches the live site

Ninjas pull and push to the `dev` branch, each editing a different page. The webmaster reviews the changes and approves or declines them. Approving merges `dev` into `main`, which starts the build on Vercel.

If two ninjas push at the same time, Git refuses the second push until that ninja has pulled. Show this on purpose in Week 1, so it isn't a surprise.

## Before Week 1: SSH keys

One Ninja account per Dojo laptop. Repeat on each laptop. Ninjas with their own account make their own key the same way.

1. On GitHub (webmaster): add each Ninja account as a collaborator on the carrickdojo.com repo, with write access. Consider protecting `main`, so it needs the webmaster's approval.
2. Generate a key. Run from the home folder (`~`). It creates a key pair for this account: `ssh-keygen -t ed25519 -C "NinjaName"`. Accept the default file name. Decide whether to set a passphrase: none means no prompts, but anyone on the laptop can use the key.
3. Show the public key. Run from `~`. It prints the key to paste into GitHub: `cat ~/.ssh/id_ed25519.pub`.
4. Add it to GitHub. In Firefox, signed in as that Ninja account, go to Settings, then SSH and GPG keys, then New SSH key. Paste the key.
5. Test the connection. Run from `~`. It checks that GitHub accepts the key and says hello with the account name: `ssh -T git@github.com`.
6. Set the git name. Run from `~`. It sets the name on commits: `git config --global user.name "NinjaName"`.
7. Set the git email. Run from `~`. It sets the email on commits. Use the account's GitHub no-reply address: `git config --global user.email "no-reply address"`.
8. Clone over SSH. Run from `~`. It downloads the repo: `git clone git@github.com:carrickdojo/carrickdojo-website.git`.
9. Check write access. Run from `~/carrickdojo-website`. It contacts GitHub as if pushing, without changing anything: `git push --dry-run origin dev`. For a full check, make a test commit on a throwaway branch and confirm it appears on GitHub.

Live USBs lose keys and git settings when they shut down, unless the USB has persistence.

## Week 1: Edit a real website

**Ready beforehand:** Dojo laptops and USBs boot, with Git and an editor. The repo can be cloned. Wi-Fi is tested. The Vercel project is connected to the repo. Each ninja has a page assigned. The SSH keys are set up.

| Time  | Block              | Mentor                                                                  | Ninjas                                                          |
| ----- | ------------------ | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| 0-10  | Welcome and editor | What we'll build over four weeks, what an editor is                     | Open the editor and GitHub, find the file explorer and terminal |
| 10-20 | Clone              | What Git and a repo are                                                 | Clone carrickdojo.com into a folder and open it                 |
| 20-30 | Read the code      | Walk through the folders, one page's HTML, and which CSS file styles it | Find a heading on their page and locate it in the code          |
| 30-40 | Change and ship    | Show edit, save, commit, pull and push                                  | Change some text or a colour, commit, pull and push to `dev`    |

In the last block the webmaster approves the changes, Vercel rebuilds, and everyone refreshes the live site to find their change.

## Week 2: Frameworks

**Ready beforehand:** Node.js and pnpm are tested on the exact laptop and USB images. Decide how the ninjas' work survives a shutdown.

| Time  | Block                    | Mentor                                                                      | Ninjas                                      |
| ----- | ------------------------ | --------------------------------------------------------------------------- | ------------------------------------------- |
| 0-10  | Install Node.js and pnpm | Talk while it installs: what Node is, and why a website needs a build tool  | Run the installs and check the versions     |
| 10-20 | Create the Svelte app    | Talk while it runs: what a framework is, and what it saves you from writing | Create the app and open it in the editor    |
| 20-30 | Run it                   | Show `pnpm run dev` and how the page updates by itself                      | Edit the main page and watch it change      |
| 30-40 | Make it theirs           | Compare a Svelte component with plain HTML                                  | Add a heading, a button and a colour. Recap |

## Week 3: Publish your own

**Ready beforehand:** GitHub accounts as in Week 1, and Vercel accounts to match. Last week's apps are still available.

| Time  | Block             | Mentor                                              | Ninjas                                         |
| ----- | ----------------- | --------------------------------------------------- | ---------------------------------------------- |
| 0-10  | GitHub            | What a remote repo is                               | Create a repo and push the app                 |
| 10-20 | Vercel            | Sign-up and import                                  | Create or use the account and connect the repo |
| 20-30 | Deploy and update | Show the first deploy                               | Make one change, commit and push               |
| 30-40 | Test the build    | Show a build log and what a failed build looks like | Check the new live page. Recap                 |

## Week 4: A game

**Ready beforehand:** a tested starter Svelte app. Phaser must load in the browser only, not on the server, so test that first.

| Time  | Block                     | Mentor                                                            | Ninjas                                                       |
| ----- | ------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| 0-10  | Phaser and a blank screen | What a game is made of: scene, sprites, input and the update loop | Install Phaser, add a game page and show a blank screen      |
| 10-20 | Look                      | Loading an image                                                  | Add a background and a character                             |
| 20-30 | Movement                  | Keyboard input                                                    | Move the character                                           |
| 30-40 | Goal                      | Collisions and score                                              | Add a goal, play and tweak. Next steps: the Phaser tutorials |

Finish by showing where the Phaser tutorials are, and how this compares with Scratch.
