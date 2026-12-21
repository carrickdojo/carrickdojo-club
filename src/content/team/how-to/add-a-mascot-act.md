---
title: Add a mascot act
description: How to give Sionna the robot a new animation, and see it run.
order: 6
level: beginner
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/architecture, team/how-to/add-a-docs-page]
tags: [content]
icon: '🤖'
created: '2026-12-17'
updated: '2026-12-20'
revisions: 6
---

Sionna (SHIN-uh) is the CarrickDojo robot. From time to time she runs in along the bottom of the page, stops in the middle, does something, and runs away. Everything she does is an **act**, and every act is one small file. You can add your own.

## The words we use

| Word          | What it means                                                                             |
| ------------- | ----------------------------------------------------------------------------------------- |
| **Character** | Who is animated. Today that is Sionna, the robot.                                         |
| **Part**      | A piece of her that can move: `head`, `arm-front`, `eyes`, and so on (the list is below). |
| **Prop**      | Something an act adds for a moment, such as a belt, a sign or flying `{ }`.               |
| **Act**       | One animation, made of steps. One act is one file.                                        |
| **Stage**     | The code that decides when she appears and plays the acts. You never need to change it.   |

## The four kinds of act

- `entrance`: how she arrives. You say how long the trip to the middle takes.
- `act`: what she does in the middle.
- `exit`: how she leaves. You say how long the trip takes.
- `click`: what she does when someone clicks or taps her.

A visit is one entrance, one act and one exit, picked by chance. The `weight` of an act is how often it is picked compared with the others of its kind. A rare surprise has a small weight, such as `0.15`.

## Make an act

1. In the project folder, copy an act that is close to what you want. `wave.ts` is a good one to start from:
   `src/lib/mascot/characters/robot/acts/wave.ts`
2. Give the copy a new name, such as `high-five.ts`. Use lower case letters, digits and dashes.
3. Change `id` to the same name (`'high-five'`). The build leaves out an act whose `id` doesn't match its file name.
4. Change `title`, and set `author` to **your nickname or persona**, never your real name.
5. Change the steps (see below), then look at it in the gallery.

There is nothing to register: a new file in that folder is found by itself.

## What a step looks like

```ts
{
	part: 'arm-front',                // which part moves
	keyframes: [                      // where it goes, one after another
		{ transform: 'rotate(0deg)' },
		{ transform: 'rotate(-55deg)' },
		{ transform: 'rotate(0deg)' }
	],
	duration: 800,                    // milliseconds for one go
	at: 200,                          // wait this long after the act starts (default 0)
	iterations: 3,                    // how many times (default 1)
	alternate: true                   // forwards then backwards (default false)
}
```

All the steps of an act start together, so use `at` to line them up. A negative `rotate` turns a part anticlockwise.

### What a keyframe may change

Only three things:

- `transform`: `translate`, `translateX`, `translateY`, `rotate`, `scale`, `scaleX`, `scaleY`, `skewX`, `skewY`, with plain numbers and `px`, `deg` or `%`. For example `'translateY(-20px) scale(1.2)'`.
- `opacity`: from 0 to 1.
- `filter`: `brightness(...)`, `saturate(...)` and `hue-rotate(...)` only.

The picture is **556 wide and 666 tall**, and she is drawn small on the page, so sizes need to be generous: a `translateY(-20px)` is hardly seen. Think in tens and hundreds.

## The parts

`robot` (the whole of her, turning about her feet), `head`, `antenna`, `antenna-ball`, `eyes`, `eye-left`, `eye-right`, `mouth`, `neck`, `body`, `chest-panel`, `light-1`, `light-2`, `arm-front`, `arm-back`, `base`, `base-dot-1`, `base-dot-2`, `base-dot-3`, and `tread-roll` (slide it down 26px over and over and her tracks roll).

## Props, speech bubbles and days

- **A speech bubble:** `bubble: 'Dia duit, ninja!'`. Plain text, 40 characters at most. Irish is welcome: _Dia duit_ (hello), _Maith thú_ (well done), _Slán_ (goodbye), _Cód_ (code), _Úps_ (oops).
- **A prop:** add it to `props` with an `id`, a `kind` (`text`, `circle`, `rect`, `belt` or `sign`), and where it sits (`x` and `y` in the same 556 by 666 space). It starts invisible, so give it a step that sets `opacity`. Then use its `id` as the `part` in steps to move it. `juggle.ts` and `belt-trick.ts` show how.
- **Only some days:** `days: ['sat', 'sun', 'mon']`.

## The limits

They keep acts short, kind and safe. An act that breaks a limit is **left out, with a warning, and never stops the build**.

- No more than 40 steps and 12 props. A step may not run longer than 12 seconds in all.
- An entrance or exit takes 0.8 to 6 seconds. An act is best under 8 seconds.
- Words (bubbles, signs) are plain text only: letters, digits and simple punctuation. No links and no markup.
- No sound, no pictures from the internet, and nothing but the three things a keyframe may change.
- Never use a real name or a photo. Never put a child's real name in `author`.

## See it run

1. Run `pnpm run dev` and open `/mascot`: every act is listed with a **Play** button.
2. Or add `?mascot=high-five` to any address on the dev server to play your act at once (`?mascot=now` plays a random one).
3. If your act isn't in the list, look at the terminal and the browser console for a line starting `mascot:`. It says what to fix.

Sionna doesn't run for people who ask their computer for less movement, or whose account setting for Sionna (Account settings, Comfort) is "Never move", so switch those off when you test ("Always move" makes her run whatever the computer says). The robot icon in the footer turns her off and on.

## Share it

Like all content, a new act goes in through git: a mentor reads it, and the webmaster approves it by merging. Check the page `/mascot` once it is live: your act and your nickname are listed there.
