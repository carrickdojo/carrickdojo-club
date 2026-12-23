---
title: Members' projects
description: How members saved projects work, covering owners, who can see them, copies, limits and deletion.
order: 7
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/architecture, team/how-it-works/sign-in-and-privacy]
tags: [privacy, sign-in]
icon: '📁'
created: '2026-12-18'
updated: '2026-12-23'
revisions: 11
---

A **project** is anything a member makes on the site and saves: a web page, pixel art, a sprite animation, a Python program, a block program. This page is the foundation the tools build on. It is about who owns a project and who may see it. The tools themselves come later.

## The rules

- A project belongs to one member. Only the owner can change it, share it, or delete it.
- It is **private** until the owner shares it. Nothing is ever public: only people with a club account can see a project.
- The owner can share it with **chosen members** (one by one, by nickname) or with **all members** (every account, including ninjas, mentors, committee and guardians).
- Someone it is shared with can open it but not change it. They can make their own copy (a **clone**) only if the owner ticked **Let people who can see it make their own copy**. It is off by default.
- Champions and Safeguarding Officers can open **any** project, read only. Cloning still follows the owner's setting. Opening a project is not logged yet, and the owner is not told.
- Other members see a nickname and avatar only. A real name or email never appears.

## Limits

Each member can have **50 projects**, and one project can hold **256 KB** of content. The count is checked when a project is made. The size is checked by the database itself, so no tool can get around it. These are club rules, so they will move to the club settings pages later.

## Copies

A clone is a new private project owned by the person who made it. It keeps the title with "(copy)" added, and says "Based on a project by <nickname>". If the original owner changes their nickname the credit follows. If the original is deleted, or its owner's account is deleted, the credit keeps the last nickname we saw. Deleting a project never deletes the copies others made.

## What is stored

Three tables, made by `pnpm run db:migrate`:

| Table                | Holds                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `project`            | The owner, kind, title, content (JSON), whether it is shared with all, whether copies are allowed, the credit choice, and what it was copied from                                                                                    |
| `project_share`      | One row for each member a project is shared with one by one                                                                                                                                                                          |
| `project_submission` | A project handed in: a copy of its content, what it is for (achievement, belt or presentation), the note, the status (pending, approved, changes, presented or withdrawn), and who decided                                           |
| `library_image`      | A picture in the picture library: title, alt text, tags, group, licence, credit, the file name in the R2 bucket (and the thumbnail's), sizes, whether it is built into the site, and who added it (kept if their account is deleted) |
| `image_category`     | A group in the picture library, such as Space (an id that never changes, a name that can, and an order)                                                                                                                              |

All except `library_image` are deleted with the owner's account (a picture belongs to the club). A share also goes if the member it was shared with deletes their account.

## For developers

The rules live in one file, `src/lib/server/projects.ts`, so every page follows them. The kinds of project and the limits are in `src/lib/projects.ts`: to add a kind for a new tool, add one line to `PROJECT_KINDS`. A tool reads and saves its content through that server code and never talks to the tables itself. Someone who may not see a project gets "not found", the same as for one that doesn't exist.

**Friendly addresses.** Every project's address is a friendly name of four words, such as `/projects/calm-red-fox-river`: an adjective, a colour, an animal and a place. The name is made at random when the project is made (members never choose it, so it can never hold a real name or anything rude), is unique across the whole site, and never changes, so shared links keep working when a project is renamed. It is stored in the `slug` column of `project`, with a unique index; if two projects get the same name by chance, the insert simply tries again with a new one. The words are in `src/content/project-words.json` (checked by `pnpm run check:content`) and the code is `src/lib/project-names.ts`. **The name is not a secret.** Who may open a project is always decided by `getProject`, never by a name being hard to guess. The old address with the project's UUID still works: it moves to the friendly one. Every kind of project gets a name, because every tool saves into the same table. `pnpm run db:migrate` adds the column, gives every existing project a name, and then makes the column required, so run it just before the new version goes live.

## Web page projects

The first tool is the web page playground, for projects of kind **Web page**. Its content is saved in the project as three pieces of text: `html`, `css` and `js`. A new project starts from a small working example, or from one of the examples in the snippet library (see below).

- **The editor** is CodeMirror 6, in three tabs (HTML, CSS, JavaScript). It colours the code, suggests tags, properties and keywords as you type, and underlines code it can't parse, such as a missing bracket, quote or closing tag. It is loaded only on this page.
- **Run** (the button, or Ctrl+Enter) puts the three pieces together and runs them in the sandbox (see "Running members' code safely"). Nothing runs until you press it, so a half-written endless loop can't freeze the page. The console shows what the code prints, and its errors in plain words with the JavaScript line number.
- **Save** (the button, or Ctrl+S from anywhere on the page) saves the three pieces. Leaving with unsaved changes asks first. There is no autosave yet.
- **The screen** is laid out like the pixel art tool: the title bar at the top (click the title to rename, the licence to change it, and the Share and Delete icons open panels from the side), then a toolbar (code tabs, Run, Stop, Insert, layout, full screen, Save), then the code and the page filling the rest of the screen. The layout buttons choose **side by side**, **stacked** or **page only**, and the divider can be dragged (or moved with the arrow keys). The console is a strip under the page that opens by itself when there is an error. On a small screen the code and the page stack. The layout is not saved.
- **Other people** it is shared with, and staff, see the same screen read only. They can Run it, and make a copy if the owner allows.
- The server checks every save: the owner only, the right kind, three pieces of text, and no more than 256 KB.

To make a tool for another kind of project, follow the same pattern: a component for the tool, a `clean...` function that checks the saved shape, a starter in `starterData` (`src/lib/starters.ts`), and a `save` check in `projects/[id]/+page.server.ts`.

## Snippets and examples

The **Insert** button (owners only) opens a gallery of ready-made code, in groups: **Whole pages**, **Page parts**, **Style** and **Interactive**, each with a still preview (scripts off, no network). A **snippet** is added to what is there: its HTML goes at the cursor and its CSS and JavaScript go at the end of those boxes. An **example** (Whole pages) replaces all three boxes, after asking "Replace everything?". Nothing is saved until Save is pressed, and the examples are also offered in the **Start from** choice when making a new web page.

They live in `src/content/snippets.json`: a list of `categories` and a list of `snippets`, each with an `id`, `title` (at most 40 characters), `description` (at most 120), `category`, `kind` (`snippet` or `example`) and any of `html`, `css` and `js` (each at most 24000 characters), plus an optional `credit` (where it came from, shown under it) and `needs` (the id of a snippet whose CSS it uses, such as `carrickdojo-colours`, which is added first if the CSS box does not have it). The build stops if one is wrong, and if one loads anything from the network (a `<link>`, `<script src>`, `@import`, an `http` address in `src` or `href`, a picture that is neither a `data:` address nor from the image library address, or a `url()` that is not `data:`), because the sandbox blocks the network and it would only be broken. Snippets that need a picture draw it as an SVG or use one from the image library. The groups **From our site** and **Animations**, and the whole-page examples "A page like carrickdojo.com" and "Asteroids game", are taken from the main site's own code (the `carrickdojo-website` repository), with the credit shown under each; its pictures are replaced by drawings.

To make a draft from a page, such as one from carrickdojo.com, run `pnpm run snippets:import <address or file> --id my-id --title "My title"`. It reads the page, takes its style blocks and same-site style sheets and the `<body>`, removes scripts, pictures, frames and outside links, and **prints** a JSON entry (it writes nothing). Read it, take out people's names and anything private, trim it to the size limits, and paste it into `snippets.json`.

## Pictures

The **Images** page (sidebar, for every member) is the gallery of the picture library. It shows small thumbnails, lazily and 24 to a page, and a search box, groups and tags to find a picture. Opening one shows the full picture (fetched only then), its credit and licence, and **Copy address** and **Copy HTML** buttons. The same library is used by any project: in the web page tool, **Insert** has a **Pictures** tab that searches the same pictures. **Insert** adds an `<img>` tag with the picture's small copy (at most 200 pixels wide, so the page loads fast) and **Insert large** adds the full picture (at most 600 pixels wide); both carry the alt text and a size, and members can change them. Members never upload pictures. The only pictures a page can show are ones from the library (and `data:` pictures inside the code), because the sandbox allows images from one address only (see the sandbox page).

**Looking after the library** is for **Image curators** only (a mentor or technical mentor needs the role too; the webmaster gives it) on **Manage pictures** (`/images/manage`). Any curator can change or remove any picture. A second role, **Image helper**, exists but has no powers yet:

- **Add a picture** by choosing a file, dragging it in, or pressing Ctrl+V to paste a copied picture. Give it a title, group, alt text, tags (words to find it by, such as `robot, space`), a licence, a credit, and tick that it is a drawing or logo and not a photo of a person.
- **Edit** the words about a picture, or **remove** it (its files are deleted too, so a page that used it shows it broken). Any curator may change any picture.
- **Groups** can be added, renamed, and deleted when empty.

**Smaller and faster.** A big picture is shrunk in the browser first (so a phone photo fits Vercel's 4.5 MB upload limit), then the server saves it again as WebP: turned the right way up, at most 1600 pixels on its longest side, hidden data such as where a photo was taken removed, and made less detailed until it is at most 700 KB. A picture bigger than 320 pixels also gets a 320 pixel thumbnail for lists. Tiny pictures (256 pixels or less) are kept exactly. SVG drawings are checked (no scripts, links or embedded pictures) and tidied. **The original file is not kept.** Files are named from the title plus a random ending, so nothing is ever replaced, and browsers may keep them for a year. A file is at most 4 MB to send, the library holds 200 MB, and the code is in `src/lib/server/library.ts`, `image-optimise.ts` (it uses the `sharp` package) and `r2.ts` (the R2 keys are the four `R2_` settings in `src/env.ts`, signed with `aws4fetch`).

**Built-in pictures** are in `src/content/images.json` (the `host` address, `categories`, and `images`, each with an `id`, `title` of at most 40 characters, `alt` of at most 125 characters with no quotes, `file`, `category`, `tags` (1 to 10 clean ones), `width` and `height`, `licence` and `credit` of at most 80 characters). `pnpm run db:migrate` copies them into the database, so they are searched with the rest, and they change only in the code. To add one by hand:

**Fonts.** The web page tool has a **Fonts** group of snippets (Lato as `ourMainText`, League Gothic as `coderDojoBrandLogo`, Schoolbell, VT323 as `terminal` and iA Writer Mono), with the same names as on carrickdojo.com. The files are small WOFF2 copies (Latin letters only) in `static/fonts`, with their licences in `static/fonts/licences`: Lato, League Gothic, VT323 and iA Writer Mono are under the SIL Open Font Licence 1.1, and Schoolbell is under the Apache Licence 2.0. The code points at `https://club.carrickdojo.com/fonts/...`; while you run the site locally the preview quietly loads the same files from your own address. The preview frame may load fonts only from the site itself.

Most of the built-in pictures came from our main site (`carrickdojo.com`): the CoderDojo cartoon people, the pixel art senseis, the small illustrations, backgrounds and the Lucide line icons. Their file names were made lowercase with dashes. They are credited to the CoderDojo resource packs (or to Lucide, MIT licence, for the icons). We left out other organisations' logos, such as sponsors and tool logos.

1. Choose the picture file: a file name of lowercase letters, digits and dashes, `.svg`, `.webp` or `.png`, at most 300 KB, with no pictures of people. Check an SVG has no scripts, links or embedded images. The picture files are not kept in git, so keep your own backup copy.
2. Upload the file to the bucket (Cloudflare dashboard, R2, the bucket, **Objects**, **Upload**), using that file name.
3. Add its entry to `images.json`, then run `pnpm run db:migrate`.

The build stops if an entry is incomplete. Pictures are drawings, not photos.

## The Projects page

The **New project** area has a card for each kind (web page, pixel art and Python now; sprite animation and blocks are shown greyed out as "coming soon"). A card opens a small panel for the title, which can be left empty (it then gets a title such as "My pixel art"), and for pixel art the size, with 64 × 64 chosen. **My projects** is a grid of cards, each with a small picture (the first frame of pixel art, drawn sharp; a still, scripts-off view of a web page), the kind, licence, when it changed, who can see it (Private, Shared with N, Shared with everyone), and a status badge once handed in. The icons share (opens the project's Share panel), hand in, and delete (asks "Delete?" first). With more than three projects there is a search box and a kind filter. The list only sends the first frame of pixel art and the first 12 KB of a web page's HTML and CSS for the pictures, not the whole project.

## Handing a project in

The **hand in** icon asks what the project is for: **an achievement** (only ones a mentor gives, not the ones the site gives on its own), **a belt**, or **presenting it** at the end of a session, with an optional note of up to 200 characters. What is kept is a copy of the project as it was handed in (`project_submission.data`), so changing the project afterwards does not change what the mentor sees. A member can have 10 waiting, cannot hand the same project in twice for the same thing, and cannot ask for an achievement or belt they already hold. They can take one back while it is waiting or sent back.

Mentors (the people who may award, see `rules.ts`) have two pages in the sidebar. **Handed in** (`/mentor/submissions`) lists what is waiting for an achievement or belt, oldest first; a mentor looks at the copy and either **approves** (which gives the achievement or belt, recorded as given by that mentor) or **sends it back** with a comment of up to 200 characters. **Present** (`/mentor/present`) is the queue for the end of the session: a mentor account connected to the projector opens each project, which is shown as large as the screen allows (web pages run in the sandbox, pixel art is drawn sharp and moves if the member's motion settings allow), then **Mark as presented**, which gives the "Showed it off" achievement. Nobody can decide their own handed-in project. A dedicated screen role is planned. Nicknames and avatars only are shown, never real names. If a project is deleted, what was handed in stays (with the project link emptied) until decided; all of it goes with the member's account.

## Waiting for a review

The sharing rules, and Champions and Safeguarding Officers seeing every project, need the Safeguarding Officer's review before real use. See [Sign-in and privacy](/team/how-it-works/sign-in-and-privacy).

## Pixel art projects

The second tool is the pixel art tool, for projects of kind **Pixel art**. The size (16, 32, 64 or 128 squares each way, 64 unless another is chosen) is chosen when the project is made and can't change later. The saved content is the size, a palette of up to 32 colours, and a list of **frames**. Each frame has its pixels (one byte each, 0 for see through, otherwise a place in the palette) and how long to show it. A picture with more than one **layer** (up to 5) also saves `layers` (name, shown, locked, bottom first) and, in every frame, the pixels of each layer packed by run length (`cels`); the frame's own `pixels` is then the visible layers put together, worked out again by the server on every save, so the two always agree. Everything about the format is in `src/lib/pixel.ts`.

- **Layout:** the tools are icons down the left (with their name and key in a tooltip). Above the picture is a bar with the options for the tool in use. The picture fills the space and starts zoomed to fit. On the right are colours, whole picture actions, a real size preview and download. Along the bottom are undo, redo, zoom, grid, full screen, help and Save. On a phone the tools run across the top.
- **Help:** the **?** button turns help mode on or off (remembered in this browser). While it is on, pointing at or tabbing to any control shows what it does in the bottom line. The words are in `src/lib/pixel-help.ts`; mentors can change them there.
- **Full screen:** the button along the bottom (and the **Full screen** button in the footer, next to the theme button, on every page) makes the whole browser full screen. While the pixel tool is full screen it covers the window: the footer goes, and the header slides away until you point at the very top edge. Esc or F11 leaves, and everything comes back. Where the browser can't do full screen (an iPhone), the button only hides the header and footer.
- **Moving round:** Ctrl and scroll zooms; hold Space and drag (or drag with the middle button) to move a zoomed picture; the left mouse button draws with the first colour and the right button with the second (see through to start with, so right-click rubs out); Alt and click or the **I** key picks a colour.
- **Title bar:** above the editor, the owner clicks the title to rename the project and the licence to change it (nothing else is changed). A **Share** icon on the right opens a panel from the side with the sharing settings (all members, allow copies, certain members). A **Delete** icon opens a panel that asks before deleting. The panels slide in unless the member's **Sliding panels** Motion setting says no. Other kinds of project still have these as sections under the tool.
- **Colours:** two colours, shown as overlapping squares: the first (left button) and the second (right button). **X** swaps them; the reset button goes back to the first palette colour and see through. Click a palette square to set the first colour, right-click to set the second.
- **Drawing tools:** pencil, eraser, fill, dither (a chessboard pattern for shading), spray can (size and amount; keeps spraying while the button is held), gradient (drag a line from the first colour to the second; ordered dithering, so no new colours; fills the whole picture or the selected box; **Colours** can go through the nearest palette colours), line, rectangle, shape (circle or oval, triangle, diamond, hexagon, star, heart), stamp, text, select and colour picker. Rectangles and shapes can be outline or filled. A mirror switch draws the left-right reflection too.
- **Select:** drag a box, then drag inside it to move what is in it. Copy, cut, paste and delete work on the box (keys Ctrl+C, Ctrl+X, Ctrl+V, Delete; Esc puts it down). Copy and paste work inside one picture editor only. See through squares in a pasted piece leave the picture below as it was.
- **Stamps:** the Stamp tool shows a gallery in the right column (`StampGallery.svelte`, with the pictures in `src/lib/stamps.ts`): shapes, hats, faces, wear, gaming, science and tech, and the avatar builder. A stamp lands on the picture as a floating piece in the middle, with buttons to flip, turn, make it twice as big or half again (whole steps only, so nothing blurs), then **Enter** puts it down and **Esc** cancels. A stamp's colours join the palette; if the palette is full they become the nearest colours already there, and a message says so. The gallery knows nothing about the pixel tool, so other pages can show it with their own categories.
- **Text:** type the words, choose the size (1 to 3 times) and click where they go. It lands as a floating piece like a stamp. The font is our own 5 × 7 pixel font (`src/lib/pixel-font.ts`): capitals, digits, some marks and the Irish fadas (á é í ó ú); small letters come out as capitals.
- **Layers:** up to 5 see through sheets, listed top first on the right. Each has an eye (show or hide), a padlock, and can be picked to draw on. Buttons add a layer above this one, delete it, move it up or down, or merge it down onto the layer below. Layers are the same in every frame. A hidden or locked layer can't be drawn on (a message says why). Flip, turn and move change every layer of the frame so they stay lined up. Undo and redo cover layer changes. Hidden layers are left out of avatars and GIFs, and an avatar is saved as the flat picture only.
- **Whole picture:** flip left-right, flip up-down, turn a quarter clockwise, and move one square in any direction (what moves off the edge is lost). Each can be undone.
- **Colours:** 16 starter colours; change any colour, add up to 32, or choose a ready-made set (retro, pastel, earth tones, greyscale), which replaces the first 16 colours. Changing the palette with a ready-made set can be undone.
- **Undo and redo:** the last 50 changes.
- **Download:** as a PNG at 1×, 4×, 8× or 16× size, made in the browser. See through squares stay see through.
- **Save** is the same button as the web page tool (`SaveButton.svelte`). The server checks every save with `parsePixel`: owner only, a valid size, palette, and one to 24 frames, and no more than 256 KB.
- **Frames:** a strip along the bottom has a small picture of each frame (up to 24). Click one to draw on it. Buttons add an empty frame, copy the frame, delete it, or move it earlier or later. **Time** is how long the frame shows (100 to 5000 thousandths of a second; the lowest is 100 so nothing flashes fast). **Play** shows the animation (click the picture to stop) and **Onion skin** shows the frame before faintly under the one being drawn on. Undo and redo cover frame changes too. Flip, turn and move change only the frame being drawn on, but colours are shared by every frame. Download PNG gives the frame on screen.
- **Avatar builder:** on a 64 × 64 picture, the last tab of the stamp gallery builds an avatar from parts. Tabs choose the kind (body, face, hat, things to wear, things to hold, belt, scene), each with a grid of small pictures, and the body has a colour. **Keep** stops Randomise changing a tab, and **Use these** draws the avatar onto the layer being drawn on (it can be undone), ready to draw on. The parts are written as text in `src/lib/pixel-parts.ts`: one letter is one pixel, and most parts only list their left half. All the parts are our own drawings.
- **Import PNG:** puts a small PNG onto the picture as a piece that can be dragged into place. It must be no bigger than the picture, with sharp pixels (no half see through edges), and the picture can't go over 32 colours. The file is read in the browser and redrawn as pixels. It is never uploaded or kept.
- **Save as avatar:** for square pictures of 16, 32 or 64 pixels, a button in the bottom bar keeps a copy of the last saved picture as a pixel art avatar (see the Member avatars page). Save the picture first; the button says so.
- **Other people** see it read only, and can make a copy if the owner allows.

## Licence

Each project has a licence, set by its owner in the project's settings: not chosen yet, all rights reserved, or one of four Creative Commons licences (CC0, BY, BY-SA, BY-NC), with a link to the licence page. The choice is the ninja's own: it is a chance to learn what a licence is. A copy keeps the licence of the project it was made from and its owner can't change it. The licence is shown on the project page. It is a label only; it doesn't change who can see the project.

## Credit

How a member is named on what they make. Each member has a **default** (Account → Credit): **a ninja** (the default, no name), **my nickname**, or **no credit**. Each project can **follow the default** or choose its own (in the project's Settings and in the Share sheet). `profile.credit` holds the default (`ninja`, `nickname`, `none`); `project.credit` holds `default`, `ninja`, `nickname` or `none`. `resolveCredit` in `src/lib/credit.ts` gives the answer, and only a nickname is ever shown, never a real name or email. Where credit is shown (the sound library) it follows this setting; Creative Commons BY needs a name, so the licence step will have to handle that.

## Sound effect projects

Kind `beat`: `{ tempo, swing, scale, tracks, patterns, song, levels, effects }`, cleaned by `cleanBeatProject` (rows are 16 characters of `0` and `1`; `tracks` is one to four `{ instrument }`; `patterns` is one to four `{ drums, notes }` where `notes` has 8 rows for each track; `song` is a list of pattern numbers; `levels` holds row volumes below 100). Beats saved in the older shapes (drums and notes inside the tracks, or a single `instrument` and `notes`) are read as pattern A, so no database change is needed. See [Sound tools](/team/how-it-works/sound-tools).

Kind `song`: `{ tempo, swing, bars, key, sections, chords, effects, lanes }`, cleaned by `cleanSongProject` (`src/lib/song.ts`): `bars` is 1 to 64; `lanes` is one to four drums lanes (two when none are sent) then one to eight instrument lanes, each `{ kind, instrument?, kit?, drumLevels?, name?, level, clips }` (`kit` is one of the ids in `drum-kits.ts`, left out for "All sounds"; `drumLevels` is a volume from 0 to 99 for each drum that is not at the usual 100) where `clips` is a list of `{ start, length, bars, loop, notes }` (`start` and `length` in steps, 16 to a bar; `bars` 1 to 16; clips never overlap) with at most 512 MIDI-shaped notes `{ step, pitch, length, velocity }` each (4,000 in the whole song); `key` is one of C, G, D, A, E, B, F, Bb, Eb, Ab (default C); `sections` is up to 16 `{ name, colour, from, to }` that do not overlap; `chords` is one chord name or an empty text for each bar; songs saved without these are read with C, no sections and no chords, and songs saved with the older `timeline` shape are no longer read. The thumbnail is one stripe for each lane with a block for each bar that has notes. See Sound tools.

Kind `sound`: the content is `{ "effect": { … } }`, a recipe of numbers cleaned by `cleanSoundProject`. See [Sound tools](/team/how-it-works/sound-tools), which also covers sharing a sound with the club's sound library (the `sound_submission` table).
