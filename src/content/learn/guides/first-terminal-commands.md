---
title: First terminal commands
menuTitle: First terminal commands
description: Open the terminal and learn eight commands for looking around, making files and folders, and staying safe.
order: 4
level: beginner
volatility: low
status: needs-review
published: false
assisted: true
audience: everyone
related:
  [
    learn/topics/why-try-linux,
    learn/guides/try-linux-with-a-live-usb,
    learn/topics/what-is-a-distro
  ]
icon: '⌨️'
created: '2026-12-20'
updated: '2026-12-20'
revisions: 2
---

The **terminal** is a window where you control the computer by typing commands instead of clicking. You type a command, press Enter, and the computer does it and shows the answer.

You can try everything here in a [live USB](/learn/guides/try-linux-with-a-live-usb) session. A real terminal works on your files, so read the warning before you start.

:::warning[Data loss risk]
A command does what you type, straight away. There is **no recycle bin**: files removed with `rm` are gone. Practise only in the `practice` folder you make below, and never type a command you don't understand, especially one that starts with `sudo` or has `rm -r` in it.
:::

<img src="https://images.carrickdojo.com/robot.svg" alt="A friendly purple robot" width="120" height="120" class="float-right m-0 mb-2 ml-4 w-32" />

## 🪟 Open it

Open the menu and search for **Terminal**. You see a prompt, a line ending in `$`, that is waiting for you to type.

## 🧭 Where am I?

```
pwd
```

Shows the folder you are in, called the **working directory**. When the terminal opens you are in your home folder.

```
ls
```

Lists what is in this folder.

## 📁 Make a safe place to practise

```
mkdir practice
```

Makes a new folder called `practice`.

```
cd practice
```

Moves you into it. Use `cd ..` to go back up a folder, and `cd` on its own to go home.

## 📝 Make some files

```
touch hello.txt
```

Makes an empty file called `hello.txt`.

```
echo "Hello, Linux" > hello.txt
```

Puts the words in the file.

```
cat hello.txt
```

Shows what is inside it.

## 📋 Copy, move and remove

```
cp hello.txt copy.txt
```

Copies a file.

```
mv copy.txt hi.txt
```

Moves a file, or renames it.

```
rm hi.txt
```

Removes a file for good. Check the name first, and only use it inside `practice`.

## 🆘 Getting help

- 📖 Add `--help` to most commands to see how they work, for example `ls --help`.
- ⬆️ Press the up arrow to bring back a command you typed before.
- ⇥ Press Tab to finish a long file name for you.
- 🧹 Type `clear` to tidy the screen.

## 🏁 Try it yourself

1. Open the terminal and make a folder called `practice`.
2. Go into it and make a file called `notes.txt`.
3. Put a sentence in it and show it with `cat`.
4. Copy it, rename the copy, and list the folder.
5. Remove the copy, and list it again.

## 👉 Next

🧩 [What is a distro, and how do I choose?](/learn/topics/what-is-a-distro)
