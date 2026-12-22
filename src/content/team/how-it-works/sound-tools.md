---
title: Sound tools
description: How the sound effect maker and the sound lab work, how sounds are made and played, the limits, and the licence for the code we ported.
order: 10
level: intermediate
volatility: medium
status: needs-review
published: true
assisted: true
related: [team/how-it-works/projects, team/how-to/add-a-sound-challenge, team/how-it-works/accounts]
tags: [tooling]
icon: '🔊'
created: '2026-12-22'
updated: '2026-12-22'
revisions: 2
---

Two tools make sound: the **sound effect maker** (a project kind, Make → Sound effects) and the **sound lab** (`/sound-lab`, a teaching page). Both make the sound in the member's browser. **No sound is recorded, uploaded or sent anywhere.** The sound lab saves nothing at all; the effect maker saves only a short list of numbers in the project.

## 🌊 What a sound is, in our code

A sound is a list of numbers: 44,100 of them for each second (`SAMPLE_RATE`). Each number is how far the speaker is pushed at that moment. Drawing the list gives the wave picture; playing it gives the sound.

| File                                   | Does                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/sound-effect.ts`              | The effect recipe (20 named numbers), its limits and help text, the presets, **Surprise me**, and cleaning of anything loaded from storage |
| `src/lib/audio.ts`                     | `buildSamples` (recipe to numbers), the wave peaks, WAV export, and playing through Web Audio                                              |
| `src/lib/sound-lab.ts`                 | The lab's four settings (shape, pitch, volume, speed) and the plain tones it makes                                                         |
| `src/lib/components/SoundMaker.svelte` | The effect maker                                                                                                                           |
| `src/lib/components/SoundLab.svelte`   | The sound lab                                                                                                                              |
| `src/lib/components/WaveView.svelte`   | The wave picture (also used for project thumbnails)                                                                                        |
| `src/lib/sound-challenges.ts` + JSON   | The challenges (see [Add a sound challenge](/team/how-to/add-a-sound-challenge))                                                           |

## 🧭 Helping members understand it

Every slider has a plain-words line under it, written in `CONTROLS` in `sound-effect.ts`: say what it does, give an example, and say when it does nothing. The effect maker has a short "How to make a sound effect" box and a **Volume over time** picture in the Time group (drawn from the four time sliders). The lab has a **How to read this** box beside the picture and a small note under each readout. On a big, tall screen the buttons and the wave stay in view while the sliders are moved, and the challenge list stays in view beside the tool. Each challenge says where to look and what the member learned.

## 🧾 Code we ported (licence)

`buildSamples` is a TypeScript port of **ZzFX Micro 1.4.0** by Frank Force, MIT licence. We did not install the package: the code is ours, with named settings, no randomness (a recipe always makes the same sound), and the volume applied at the end. The licence notice is kept at the top of `audio.ts` and must stay there. Nothing is downloaded when the tool runs.

## 🛡️ Limits and safety

- A sound lasts at most **30 seconds** (`MAX_SOUND_SECONDS`). Tools keep it much shorter by default. For sounds meant for a web page, aim for **3 seconds or less** (`WEB_PAGE_SECONDS`), which keeps pages light.
- `cleanEffect` clamps every number into its range, so a bad or edited recipe cannot make a huge or endless sound. Saved projects are cleaned again on load and on save.
- Playing goes through a limiter (a compressor) and a volume that follows the member's **site volume** (Comfort), so a sound cannot suddenly blast. The page tells members to start with their own volume low.
- Nothing plays until the member presses **Play** (or lets go of a slider if they ticked that box).
- Download makes a 16-bit mono WAV in the browser (`downloadWav`).

## 💾 What is saved

A sound effect project has the kind `sound` and holds `{ "effect": { …20 numbers… } }`. No new table. The project's thumbnail is the wave, drawn from the recipe. The credit and licence are the same as other projects (see [Members' projects](/team/how-it-works/projects)).

## 📚 The sound library

The sound library works like the picture library (see Pictures in the docs): each sound is a **WAV file in a Cloudflare R2 bucket** (`carrickdojo-sounds`), served from one address (`host` in `src/content/library-sounds.json`, `https://sounds.carrickdojo.com`), with a group, tags, a licence, a credit and a short "what it sounds like" for people who cannot hear it. A sound lasts at most `LIBRARY_MAX_SECONDS` (10).

- **Looking:** every signed-in member sees the **Sound library** (`/sound-library`, under Make): search by words, group and tag, 24 to a page, each with a Play button, a small picture of how loud it gets, its credit and licence. **Report this sound** marks it for a curator (a member cannot report their own).
- **Two ways in:**
  - A **Sound curator** (role `sound-curator`, given with `pnpm run roles:grant <email> sound-curator`) uses **Manage sounds** (`/sound-library/manage`) to upload a WAV (plain 16-bit, up to 10 seconds and 2 MB), edit its words, remove it, look at reported sounds (**It is fine** clears a report) and manage the groups. The tick box says it is not a recording of a person. This is also how the webmaster adds a sound directly.
  - A member makes a sound in the effect maker and sends it in. On a sound effect project, **Share with the club** (owner only) sends the last saved version, with a licence (CC0 or CC BY for now: placeholders until the licences are settled) and a credit (a ninja, nickname or none). CC BY does not go with "no credit". A member can have `MAX_WAITING` (5) waiting at once.
- **Reviewing:** a member with the role **Sound reviewer** (`pnpm run roles:grant <email> sound-reviewer`) sees **Review sounds** (`/sound-library/review`; everyone else gets "not found"). They listen (the sound is made again in the browser from its numbers), then approve, send back or turn down. To approve they also choose the group, tags and what it sounds like. The site then makes the sound into a WAV, writes it to the bucket and adds it to the library. A note is needed to send back or turn down and goes to the member (300 characters). Nobody can review their own sound.
- **Withdrawing:** a waiting sound can be withdrawn and is gone. For an approved sound the member can **stop sharing it as theirs**: it stays in the library, because the licence lets others keep using it, but its maker is emptied, so it shows "by a ninja". If a curator removes a member's sound, its submission becomes "Not accepted" with a note.
- **Using one:** in the web page tool, **Insert**, then **Sounds**. The page gets `<audio src="https://sounds.carrickdojo.com/…wav">`, a play button and a comment with its maker and licence. The page sandbox allows sounds from that one address and nowhere else (`media-src` in `src/lib/sandbox.ts`). Removing a sound stops it playing on any page that uses it. Inserting a sound gives the **Sound designer** achievement (trigger `insert-sound`, called from `/api/insert-sound`).

Data: the tables `library_sound` and `sound_category` (library, built by `pnpm run db:migrate`, like `library_image`) and `sound_submission` (members' requests: the recipe, licence, credit choice, status, note and who decided). Sounds built into the site would go in `library-sounds.json` and are copied in by `db:migrate`; the list is empty for now, and the groups in it are the starting groups. The maker's name is never stored on a member's sound: only their choice, and the nickname is read when it is shown. When an account is deleted, an approved sound stays (maker emptied) and any other submission is removed (`accounts:purge`). **Settings:** the sounds bucket is `R2_SOUNDS_BUCKET`; it uses the same `R2_ENDPOINT` and keys as the pictures, so that R2 token must cover both buckets (see Branches and deploys). Without them, **Manage sounds** says sounds are not set up and approving a sound is refused. Code: `src/lib/sound-library.ts` (limits, address, types), `src/lib/sound-wav.ts` (reads a WAV and draws its small picture), `src/lib/server/sounds.ts` (the library), `src/lib/server/sound-submissions.ts` (submitting and review), `src/lib/server/r2.ts` (storage), `src/lib/sound-insert.ts` (the page code), components `SoundCard`, `SoundSubmit` and `SoundPicker`.

## 🥁 The beat maker

Project kind `beat` (`src/lib/components/BeatMaker.svelte`, data in `src/lib/beat.ts`). A grid of 16 steps: nine drum rows and eight note rows of one instrument (a pentatonic scale, so any mix sounds good). A row is saved as 16 characters, `1` for a hit and `0` for a rest.

It uses **Tone.js** (`tone`, MIT, a new package), loaded with `import('tone')` only when Play is first pressed, so no other page pays for it. Tone's clock (the Transport) calls `playStep` for every sixteenth step; `Players` play the drums and a `Sampler` plays the instrument notes (it stretches the few recorded notes to reach the rest). Everything goes through one gain (the site volume, `playbackGain`) and a limiter.

The samples are WAV files in the sounds bucket under `instruments/<instrument>/<note>.wav` and `instruments/drums/<drum>.wav`, listed in `src/content/instruments.json` (CC0, from the Versilian Community Sample Library). Sharps are written `s` in file names (`as2.wav` is A#2). Tone loads them with fetch, so the bucket needs a CORS rule allowing the club site's address. To add an instrument, add the files and an entry in `instruments.json`.

## 🎨 How the tools look

The beat maker and the sound effect maker share the same parts: `Card`, `Badge`, `Slider` and `Toggle Group` (`src/lib/components/ui`, from shadcn-svelte on bits-ui), `Popover`, `Knob` (a round control like on a mixing desk: drag it, use the arrow keys, double-click to reset; it is a `role="slider"` for screen readers), `BeatScope` (the wave line and spectrum bars, drawn from Tone.js analysers only while playing and only if movement is allowed), `Equaliser` (the bouncing level meter) and `DrumGlyph` (the drum pictures). Colours come only from theme variables (`--primary`, `--cat-*`), so they follow day, night and the member's theme. Anything that moves (pad pop, the playing step, the meter) asks `motion.allowed('screens')` first.

## 🎼 Tracks

A beat has one to four tracks (`MAX_TRACKS` in `beat.ts`). Each track is one instrument with its own 8 note rows and its own Tone.js `Sampler`, loaded when the track is added or its instrument is changed (`loadEngine`). The grid shows the drums and the notes of the track being edited. Mute and solo are kept per track (`track-0`, `track-1`...) and per drum. Squares can be painted by dragging (`padDown` and `padEnter`); keyboard users switch a square with Space or Enter.

## 🎛️ The beat maker's effects and mixing

The beat's sound goes through one chain, built in `loadEngine` in `BeatMaker.svelte`: input, **Muffle** (a low-pass filter), **Crunch** (distortion), **Echo** (a feedback delay timed to the beat), **Reverb** (Freeverb), the beat's **Volume** and the limiter. The knobs are saved in the project as `effects` (each 0 to 100, cleaned by `cleanEffects` in `beat.ts`; Volume can only turn the site's volume down). The knob-to-number rules are in `applyEffects`. **M** (mute) and **S** (solo) on each drum row, and one pair for all the notes, are for listening only and are not saved. `BeatScope` reads two Tone analysers on the limiter's output.

## 🏁 Not done yet

Instrument samples, a step sequencer, a melody maker and voice to notes are planned and each needs its own go-ahead. Licences for shared sounds are placeholders until the club settles them.

## 🔎 If something goes wrong

- **No sound:** the browser starts audio only after a click, so press **Play**. Check the site volume under Comfort.
- **A new sound kind fails to save:** the recipe was probably rejected by `cleanSoundProject`; look at the numbers in `sound-effect.ts`.
- **Tested in Chrome only** at the time of writing; also try Firefox.
