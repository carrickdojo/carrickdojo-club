---
title: Try Linux with a live USB
menuTitle: Try Linux (live USB)
description: Run Linux Mint from a USB stick to try it out, without installing anything on your laptop.
order: 2
level: beginner
volatility: medium
status: needs-review
published: false
assisted: true
audience: everyone
related:
  [
    learn/topics/what-is-an-operating-system,
    learn/guides/back-up-before-you-change-your-computer,
    learn/guides/open-the-boot-menu
  ]
icon: '🐧'
created: '2026-12-20'
updated: '2026-12-22'
revisions: 3
---

A **live USB** is a USB stick with Linux on it. Your laptop starts from the stick instead of its own disk, so you can try Linux without installing it. When you shut down and take the stick out, the laptop starts Windows as normal.

This guide uses Linux Mint, which is made for people new to Linux.

:::warning[Data loss risk]
Do the [backup guide](/learn/guides/back-up-before-you-change-your-computer) first. Writing the stick erases **everything on the USB stick**. Choose the right device when you write it, because picking your laptop's disk by mistake would erase that instead. Do not click **Install** in the live session unless you mean to: that is a different guide.
:::

<img src="https://images.carrickdojo.com/laptop.svg" alt="A laptop showing lines of code" width="120" height="120" class="float-right m-0 mb-2 ml-4 w-32" />

## 🧰 What you need

- 🔌 A USB stick of 8 GB or more, with nothing on it that you need
- 👪 A parent or guardian's permission to use the laptop this way
- 🌐 A working computer with internet, to download and write the stick

## ⬇️ 1. Download Linux Mint

Download the Cinnamon edition from the official site, [linuxmint.com](https://linuxmint.com). It is a file ending in `.iso`. Only download it from the official site or a mirror it links to.

## 🔍 2. Check the download

Check that the file wasn't damaged or changed. Linux Mint explains how on its [verify page](https://linuxmint.com/verify.php): you work out the file's SHA256 sum and compare it with the one published by Linux Mint. If they don't match, download it again.

## ✍️ 3. Write it to the USB stick

:::warning[Data loss risk]
This erases the whole stick. Check the stick's name and size in the tool before you press the button to write.
:::

We use **Raspberry Pi Imager**. You don't need a Raspberry Pi: it writes images for ordinary computers too, it is free and open source, and it runs on Windows, macOS and Linux.

1. ⬇️ Download Raspberry Pi Imager from [raspberrypi.com/software](https://www.raspberrypi.com/software/) and open it.
2. 💻 If it asks which Raspberry Pi you have, you aren't making one. Pick any, or "no filtering" if you see it.
3. 📀 Choose the operating system: scroll down and pick **Use custom** (the wording may be a little different), then choose the Linux Mint `.iso` file you downloaded.
4. 🔌 Choose your USB stick. Check the name and size match.
5. ⚙️ If it offers to customise settings, say no. Those are for Raspberry Pi.
6. ▶️ Click **Write** and wait until it says it has finished.

Copying the `.iso` onto the stick like an ordinary file does not make it bootable.

## 🚪 4. Start the laptop from the stick

1. 🔌 Leave the stick plugged in and **restart** the laptop.
2. ⌨️ As it starts, tap the key for the **boot menu**. The next guide, [Open the boot menu](/learn/guides/open-the-boot-menu), shows the key for each make of laptop and what to do if it doesn't work.
3. 🔌 Choose the USB stick from the list.
4. 🐧 Choose **Start Linux Mint** and press Enter.

Linux Mint works with Secure Boot, so you don't normally need to turn it off for a live session.

:::note[If Windows asks for a recovery key]
Some laptops encrypt the disk with BitLocker. Changing start-up settings can make Windows ask for a long recovery key the next time it starts. Make sure you have that key (see the backup guide) before you try this.
:::

## 👀 5. Look around

You can open the browser, the file manager and the terminal. Changes you make in a live session are lost when you restart, so nothing you do there changes your laptop.

## 🏠 6. Go back to normal

1. 🔴 Click the menu, choose **Shut Down**, and wait.
2. 🔌 Take the USB stick out when asked.
3. 🪟 Start the laptop. It boots into Windows as it did before.

## 🆘 If it doesn't work

- 🔄 The stick doesn't show in the boot menu: write it again, or try another USB port or stick.
- 🔐 A "Secure Boot" error: ask a mentor before changing any setting.
- 🙋 Still stuck: ask at the Dojo. Don't change settings you don't understand.

## 👉 Next

🖥️ [What is an operating system?](/learn/topics/what-is-an-operating-system)
