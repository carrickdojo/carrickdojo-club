---
title: Web App ninja guide
menuTitle: Ninja guide
description: What we do each week of the Build a Web App course, with the steps and what you will be able to do at the end.
order: 2
volatility: medium
published: true
status: reviewed
assisted: false
audience: ninja
icon: '🥷'
created: '2026-12-16'
updated: '2026-12-17'
revisions: 5
---

Four weeks, 40 minutes each. Ninjas change our main website, build their own web app, put it online and make a simple game with Phaser.js. It is a big step after Scratch. It is a jumping in at the deep-end course for web development, and there will be lots of new concepts and tools that take years to learn - but this course is about a fun project to start.

::toc[On this page]

## 🌐 Week 1: Edit a real website

:::tip[What you'll learn]
How a website is built from HTML and CSS, and how a change you make reaches the live site.
:::

Steps:

1. Install Git if it isn't already (a mentor will help you check).
2. Open VSCode or VSCodium, and a browser at github.com.
3. Sign in to GitHub with a Ninja account, or your own if you're 13 or older.
4. Download (clone) the carrickdojo.com code and open it.
5. Switch to the `dev` branch.
6. Open your page. Find its HTML and the CSS that styles it.
7. Change some text and a colour. Save. Check it in Firefox.
8. Commit your change with a short message.
9. Pull, then push to `dev`.
10. A mentor checks your change and approves it.
11. The site rebuilds. Refresh the live site and find your change.

```mermaid title="How your change reaches the live site"
graph LR
  accTitle: How your change reaches the live site
  A[Edit your page] --> B[Commit]
  B --> C[Pull, then push to dev]
  C --> D{Mentor approves?}
  D -->|Yes| E[Merged to main]
  E --> F[The site rebuilds]
  F --> G[Your change is live]
```

:::important[By the end you can]
Find a page's HTML and CSS, change them, and send your change to the live website.
:::

## 🧩 Week 2: Frameworks

:::tip[What you'll learn]
What a framework is and why developers use one.
:::

Steps:

1. Install Node.js.
2. Install pnpm.
3. Check both work.
4. Create a new Svelte app.
5. Install its packages.
6. Start it with `pnpm run dev`.
7. Open it in Firefox.
8. Edit the main page and watch the browser update by itself.
9. Add a heading, a button and a colour.

:::important[By the end you can]
Create a Svelte app, run it on your own laptop, and change its main page.
:::

## 🚀 Week 3: Publish your own

:::tip[What you'll learn]
How an app gets from your laptop onto the internet.
:::

Steps:

1. Open your Week 2 app.
2. Create a GitHub repo for it.
3. Connect your folder to the repo.
4. Commit and push.
5. Create or sign in to Vercel.
6. Import your repo and deploy.
7. Open your live link.
8. Make a change, commit and push.
9. Watch it rebuild and check the live page.

:::important[By the end you can]
Put your own app online and update it.
:::

## 🎮 Week 4: A game

:::tip[What you'll learn]
What a game is made of (a scene, a character, controls, a score), and how Phaser.js helps you build one.
:::

Steps:

1. Open your app.
2. Install Phaser.
3. Add a new game page.
4. Start Phaser on that page.
5. Show a blank game screen.
6. Add a background and a character.
7. Move the character with the keyboard.
8. Add a goal and a score.
9. Play and tweak it.
10. Commit and push, so your game goes live.

:::important[By the end you can]
Build a simple game page and keep going with the Phaser tutorials.
:::

## Before you come

:::warning
To use your own laptop, you will need to be able to install three applications - VSCode, Git and Node.js. Node.js can be a bit messy and won't work on some machines and Chromebooks. The Dojo laptops can be used for this project.
:::
