---
title: Member avatars
description: How avatars work, covering classic avatars, pixel art avatars, who can see them, limits and deletion.
order: 8
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/projects, team/how-it-works/architecture]
tags: [privacy, sign-in]
icon: '🙂'
created: '2026-12-18'
updated: '2026-12-22'
revisions: 9
---

An **avatar** is the small picture shown next to a member's nickname. There are two kinds.

## Classic avatars

Four choices: a character, a colour, a hat and a face. They are saved as four short IDs, never as a picture, so they hold nothing personal. They are always available as the starting point, and as the fall back if a pixel avatar is deleted.

## Pixel art avatars

A pixel art avatar is a picture the member drew in the pixel art tool and saved with **Save as avatar**. Nobody uploads files: the picture can only be drawn on the site.

- **Size:** square, 16, 32 or 64 pixels, with up to 32 colours. Small and few colours keeps them from being photos.
- **Limit:** 50 saved avatars for each member. They go when the member's account is deleted.
- **Saved avatars don't change.** "Save as avatar" keeps a copy of the picture as it was last saved. To change one, **Open a copy** (it becomes a new pixel art project), draw, and save it as a new avatar. This is what lets the picture be kept by the browser for good.
- **Using one:** on the Avatar page (the smiley in the sidebar), **Use** makes a saved avatar the current one. The classic avatar stays saved as the fall back. Deleting the avatar in use puts the member back on the classic avatar.

## Animated avatars

A picture can have up to 24 **frames** (see Members' projects), each shown for 100 to 5000 thousandths of a second. The shortest is 100 because faster flashing can harm people who are sensitive to it. **Save as avatar** keeps every frame. An animated avatar is shown as a moving GIF, and as a still picture (the first frame) when motion is off.

Whether it moves is up to each member: **Account settings, Comfort** has a choice for animated avatars and another for Sionna the robot. Each is **Follow my browser** (the default, which follows the browser's "reduce motion" setting), **Always move**, or **Never move**. The choices are saved on the account, so they follow the member to any computer. Nothing moves before the settings have arrived, so a member who turned motion off never sees a flash of it.

## Making one from parts

In the pixel art tool, a 64 × 64 picture has an **Avatar builder**, the last tab of the stamp gallery (choose the Stamp tool): pick a body, face, hat, things to wear and hold, a belt and a scene, then **Use these**. Randomise picks a random look, and **Keep** on a tab stops Randomise changing it. The same parts (hats, faces, things to wear and hold) are also in the gallery as stamps to place anywhere. The result is just pixels on the picture, so it can be drawn on, saved and saved as an avatar like any other picture.

**Import PNG** puts a small picture from the computer onto the picture. It is read in the browser, redrawn as pixels (no more than 32 colours, no soft edges, no bigger than the picture) and never uploaded.

## Who can see them

- Only signed-in members can fetch an avatar's picture. It is never on a public page.
- A picture can be fetched by its owner, by the Champion and Safeguarding Officer (the **All avatars** page in the sidebar shows every saved avatar with the owner's nickname, and either can delete one: that member goes back to their classic avatar), and by any signed-in member if it is somebody's **current** avatar. Other saved avatars stay private to their owner.
- The picture is a PNG the site draws from the saved pixels, at `/avatars/<id>.png`. The browser keeps it privately for a year, because it never changes.

## For developers

- The rules are in `src/lib/avatars.ts` (sizes, limits, the check for a good avatar) and `src/lib/server/avatars.ts` (everything that touches the database). Never query the `avatar` table from a page.
- The member's current avatar is `profile.avatar`: the four classic IDs and an optional `pixelId`. `cleanAvatar` keeps only a `pixelId` that looks like an ID, so nothing else can be put there.
- `Avatar.svelte` is the only place that draws an avatar. It shows the PNG when there is a `pixelId`, and the classic drawing otherwise or if the picture can't be loaded.
- The parts are in `src/lib/pixel-parts.ts` and the panel is `AvatarParts.svelte`. Importing is `pieceFromRgba` in `src/lib/pixel.ts`. The staff page is `src/routes/(member)/staff/`, behind `requireStaff`.
- Avatars are stored in the same format as the pixel art tool (see Members' projects), frames and all, but only as the flat picture: layers, including hidden ones, are not kept. `/avatars/<id>.png` is always the first frame; `/avatars/<id>.gif` is the moving picture, drawn by `src/lib/server/gif.ts` and only there for an avatar with more than one frame. A member's `profile.avatar` has `animated: true` for such an avatar, and `Avatar.svelte` is the only place that chooses between the two, using `motion` (`src/lib/motion.svelte.ts`). It shows the still picture until the member's settings have arrived.
