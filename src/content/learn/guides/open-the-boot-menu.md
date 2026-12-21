---
title: Open the boot menu
menuTitle: Open the boot menu
description: How to tell your laptop to start from a USB stick, using the boot menu key for your make of laptop.
order: 3
level: beginner
volatility: medium
status: needs-review
published: false
assisted: true
audience: everyone
related:
  [learn/guides/try-linux-with-a-live-usb, learn/guides/back-up-before-you-change-your-computer]
icon: '🚪'
created: '2026-12-20'
updated: '2026-12-20'
revisions: 2
---

When you switch on a computer, it looks for an operating system to start. Normally it picks the one on its own disk. The **boot menu** is a short list shown at start-up where you choose a different place to start from, such as a USB stick.

You need it to start a [live USB](/learn/guides/try-linux-with-a-live-usb). It changes nothing: it only decides what starts this one time.

:::note[Boot menu or BIOS?]
The boot menu is not the same as the **BIOS** or **UEFI settings**. The settings screen lets you change how the laptop is set up, and a wrong change can cause problems. You only need the boot menu for this.
:::

<img src="https://images.carrickdojo.com/find-info.png" alt="A magnifying glass over teal speech bubbles" width="136" height="127" class="float-right m-0 mb-2 ml-4 w-32" />

## ⌨️ How it works

1. 🔌 Plug in the USB stick.
2. 🔄 Click **Restart** in Windows. Don't use **Shut down**: on many laptops that is only a deep sleep, and the key may not work.
3. 👆 As soon as the screen goes dark, **tap the key again and again**, about once a second. Don't hold it down. Keep tapping until a menu appears.
4. 🖱️ Use the arrow keys to choose the USB stick, then press Enter. It may be named after the make of the stick, or say "USB" or "UEFI".

If you miss it, the laptop just starts Windows. Restart and try again.

## 🔑 Which key?

The key depends on who made the laptop, and sometimes on the model. These are the common ones:

| Make of laptop       | Boot menu key                                                |
| -------------------- | ------------------------------------------------------------ |
| 🟦 Dell              | F12                                                          |
| 🟦 HP                | Esc, then F9                                                 |
| 🟦 Lenovo            | F12. On a ThinkPad, press Enter first, then F12              |
| 🟦 Acer              | F12 (it may need to be turned on in the BIOS settings first) |
| 🟦 ASUS              | Esc or F8                                                    |
| 🟦 MSI               | F11                                                          |
| 🟦 Samsung           | Esc or F12                                                   |
| 🟦 Toshiba           | F12                                                          |
| 🍎 Apple Mac (Intel) | Hold the Option key as it starts                             |

On some laptops you also need to hold the **Fn** key to use the F keys.

## 🔎 Not sure which one?

- 👀 Watch the first screen as it starts. Many laptops show a line such as "Press F12 for boot menu".
- 🌐 Search the web for your laptop's make and model plus "boot menu key".
- 📖 Check the manual, or ask a mentor.

## 🪟 If Windows starts too fast

Some laptops start so quickly you can't tap the key in time. You can ask Windows for the menu instead:

1. 🖱️ Click **Start**, then **Power**.
2. ⇧ Hold the **Shift** key and click **Restart**.
3. 🛠️ Choose **Troubleshoot**, then **Advanced options**, then **Use a device** (or **UEFI Firmware Settings** and follow the screens).
4. 🔌 Choose your USB stick.

The names of the screens vary a little between versions of Windows.

:::warning[Data loss risk]
Choose only the USB stick, and don't change other settings. Never pick an option to **reset**, **reinstall** or **remove everything**, because those erase your files.
:::

## 🆘 If it doesn't work

- 🔄 The stick doesn't appear: try a different USB port, preferably one at the back or side directly on the laptop, not a hub.
- 🔁 Windows keeps starting: restart and tap the key sooner, or use the Shift and Restart way above.
- 🔐 A Secure Boot error: ask a mentor before changing any setting.
- 🙋 Still stuck: ask at the Dojo.

## 👉 Next

🐧 Go back to [Try Linux with a live USB](/learn/guides/try-linux-with-a-live-usb) and carry on from the step you were at.
