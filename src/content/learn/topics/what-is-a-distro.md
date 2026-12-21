---
title: What is a distro, and how do I choose?
menuTitle: What is a distro?
description: What a Linux distribution is, how the main ones are related, and how to pick one to start with.
order: 3
level: beginner
volatility: medium
status: needs-review
published: false
assisted: true
audience: everyone
related:
  [
    learn/topics/why-try-linux,
    learn/topics/what-is-an-operating-system,
    learn/guides/try-linux-with-a-live-usb
  ]
icon: '🧩'
created: '2026-12-20'
updated: '2026-12-20'
revisions: 2
---

Linux is the core of an operating system, called the **kernel**. On its own you can't do much with it. A **distribution**, or **distro**, is a complete operating system built around that kernel. It adds the desktop, the programs, an installer and a way to install and update software.

Different groups make different distros, so they look and feel different, but they are all Linux.

## 📦 The software store

Every distro has a **package manager**, which installs, updates and removes software. Distros that share a family share one. Debian, Ubuntu and Linux Mint use one called APT, and Fedora uses one called DNF. That matters because help you find online for one will often work on another in the same family.

<img src="https://images.carrickdojo.com/chip.png" alt="A purple computer chip with grey pins" width="150" height="130" class="float-right m-0 mb-2 ml-4 w-32" />

## 🌳 Families

| Family     | Examples                   | Package manager |
| ---------- | -------------------------- | --------------- |
| 🌀 Debian  | Debian, Ubuntu, Linux Mint | APT             |
| 🎩 Red Hat | Fedora                     | DNF             |

Linux Mint is made from Ubuntu, and Ubuntu is made from Debian. Fedora is a separate family, sponsored by Red Hat.

## 🖼️ Desktops

The part you see and click on is the **desktop environment**. One distro can come in several. Linux Mint has three editions:

- 🌿 **Cinnamon:** the most popular, and the one we suggest. It looks familiar to Windows users.
- 🪶 **Xfce:** lighter, so a good choice for older laptops.
- 🏛️ **MATE:** a classic, traditional look.

## ✅ Which one should I start with?

For a first try on a normal laptop, we suggest **Linux Mint Cinnamon**. It is made to be easy for people coming from Windows, and it comes with a browser, an office suite and media players ready to use.

| If you...                                      | Try                 |
| ---------------------------------------------- | ------------------- |
| 🆕 are new to Linux                            | Linux Mint Cinnamon |
| 🐢 have an old or slow laptop                  | Linux Mint Xfce     |
| 🔬 want newer features, and don't mind updates | Fedora              |
| 🧰 want to learn how it all fits together      | Debian              |

## 💻 Will it fit my laptop?

Linux Mint needs at least 2 GB of memory (RAM), and 4 GB or more is recommended. It needs about 20 GB of disk space and a 64-bit processor. If your laptop is close to those limits, choose the Xfce edition.

:::note[Not Raspberry Pi OS]
Raspberry Pi OS is for Raspberry Pi boards, not ordinary laptops. We don't suggest it for a laptop.
:::

## 👉 Next

- 🐧 [Try Linux with a live USB](/learn/guides/try-linux-with-a-live-usb)
- ⌨️ [First terminal commands](/learn/guides/first-terminal-commands)
