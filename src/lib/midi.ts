// MIDI: a beat as a .mid file, to open in other music software (MuseScore, LMMS and so on). A MIDI
// file holds the notes (which note, when, how hard) and not the sound, so the other program plays
// the notes with its own sounds. The file is made in the browser from the beat; nothing is sent
// anywhere. The reading and writing of the file is done by the @tonejs/midi package. What is ours
// is how a beat maps onto MIDI: which drum is which General MIDI drum note, which instrument is
// which General MIDI program, and where the swing and the row volumes go.
import { DRUMS, INSTRUMENTS, scaleNotes, STEPS, type BeatProject } from '#lib/beat.ts';
import type { SongProject } from '#lib/song.ts';

// One quarter note is this many ticks, so one step (a sixteenth) is a quarter of it
const TICKS_PER_BEAT = 480;
const TICKS_PER_STEP = TICKS_PER_BEAT / 4;

// General MIDI percussion: each of our drums as the nearest drum note on channel 10 (note numbers as
// in the General MIDI standard). A few drums have no exact match, marked "nearest".
export const DRUM_NOTES: Record<string, number> = {
	kick: 36, // Bass drum 1
	snare: 38, // Acoustic snare
	'hihat-closed': 42, // Closed hi-hat
	'hihat-open': 46, // Open hi-hat
	clap: 39, // Hand clap
	tambourine: 54, // Tambourine
	cowbell: 56, // Cowbell
	woodblock: 76, // Hi wood block
	claves: 75, // Claves
	'frame-drum': 45, // Low tom (nearest)
	cajon: 37, // Side stick (nearest)
	conga: 63, // Open hi conga
	bongo: 60, // Hi bongo
	darbuka: 62, // Mute hi conga (nearest)
	gong: 57, // Crash cymbal 2 (nearest)
	guiro: 73, // Short guiro
	shaker: 70, // Maracas
	triangle: 81 // Open triangle
};

// General MIDI programs (the instrument numbers, counting from 0) for our note instruments. Where
// General MIDI has no exact match the nearest is used.
export const PROGRAMS: Record<string, number> = {
	glockenspiel: 9,
	xylophone: 13,
	marimba: 12,
	kalimba: 108,
	ocarina: 79,
	harp: 46,
	piano: 0,
	'upright-piano': 0,
	harpsichord: 6,
	'pipe-organ': 19,
	recorder: 74,
	'tenor-sax': 66,
	harmonica: 22,
	vibraphone: 11,
	mbira: 108,
	strumstick: 105,
	'classical-guitar': 24,
	'acoustic-guitar': 25,
	'electric-guitar': 27,
	'rock-guitar': 29,
	'electric-bass': 33,
	balafon: 13
};

// Drums in a .mid file that we do not have exactly, and the nearest drum of ours (for importing).
// A drum that is in neither this list nor `DRUM_NOTES` is left out of the song.
export const DRUM_FALLBACKS: Record<number, number> = {
	35: 36, // Bass drum 2 -> bass drum 1
	40: 38, // Electric snare -> snare
	44: 42, // Pedal hi-hat -> closed hi-hat
	41: 45, // Toms -> frame drum
	43: 45,
	47: 45,
	48: 45,
	50: 45,
	86: 45, // Surdo
	87: 45,
	49: 57, // Cymbals -> gong
	51: 57,
	52: 57,
	53: 57,
	55: 57,
	59: 57,
	61: 60, // Low bongo -> bongo
	64: 63, // Low conga -> conga
	65: 62, // Timbales -> darbuka
	66: 62,
	67: 56, // Agogo -> cowbell
	68: 56,
	69: 70, // Cabasa -> shaker
	82: 70, // Shaker
	74: 73, // Long guiro -> guiro
	77: 76, // Low wood block -> wood block
	80: 81, // Mute triangle -> triangle
	83: 54, // Jingle bell -> tambourine
	84: 81, // Bell tree -> triangle
	85: 75 // Castanets -> claves
};

// Which of our instruments to use for a General MIDI program number: an exact match if there is
// one, otherwise one from the same family (pianos, organs, guitars, strings and so on).
export function instrumentForProgram(program: number): string {
	const exact = Object.entries(PROGRAMS).find(([, number]) => number === program);
	if (exact) return exact[0];
	if (program < 8) return 'piano';
	if (program < 16) return 'xylophone';
	if (program < 24) return 'pipe-organ';
	if (program < 27) return 'acoustic-guitar';
	if (program < 29) return 'electric-guitar';
	if (program < 32) return 'rock-guitar';
	if (program < 40) return 'electric-bass';
	if (program < 56) return 'harp';
	if (program < 72) return 'tenor-sax';
	if (program < 80) return 'recorder';
	return 'xylophone';
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// "C4" is note 60, "A#2" is note 46. Anything else gives undefined.
export function midiNumber(name: string): number | undefined {
	const match = /^([A-G])(#?)(-?\d)$/.exec(name);
	if (!match) return undefined;
	const number = 12 * (Number(match[3]) + 1) + SEMITONES[match[1]] + (match[2] ? 1 : 0);
	return number >= 0 && number <= 127 ? number : undefined;
}

// How hard a note is hit, from the volume of its row (0 to 100): 100 is a strong hit (0.8)
const velocityOf = (level = 100): number => Math.min(1, Math.max(0, level / 100)) * 0.8;

// The beat as the bytes of a .mid file. `order` is the patterns to play, one after another (a number
// is a pattern, 0 is A). Returns undefined when there is not one note or hit in them.
export async function beatToMidi(
	beat: BeatProject,
	order: number[],
	title: string
): Promise<Uint8Array | undefined> {
	const { Midi } = await import('@tonejs/midi');
	const midi = new Midi();
	midi.header.setTempo(beat.tempo);
	midi.header.name = title;
	// Swing delays every second step; at the most (100%) by half a step
	const swingTicks = (beat.swing / 100) * (TICKS_PER_STEP / 2);
	const startOf = (bar: number, step: number): number =>
		(bar * STEPS + step) * TICKS_PER_STEP + (step % 2 === 1 ? Math.round(swingTicks) : 0);

	let total = 0;
	// The drums: one track on channel 10
	const drums = midi.addTrack();
	drums.name = 'Drums';
	drums.channel = 9;
	order.forEach((patternIndex, bar) => {
		const pattern = beat.patterns[patternIndex] ?? beat.patterns[0];
		for (const drum of DRUMS) {
			const note = DRUM_NOTES[drum.id];
			const level = beat.levels[drum.id] ?? 100;
			if (note === undefined || level === 0) continue;
			for (let step = 0; step < STEPS; step += 1) {
				if (pattern.drums[drum.id]?.[step] !== '1') continue;
				drums.addNote({
					midi: note,
					ticks: startOf(bar, step),
					durationTicks: TICKS_PER_STEP / 2,
					velocity: velocityOf(level)
				});
				total += 1;
			}
		}
	});

	// The instruments: one track each, on its own channel (channel 10 is for the drums)
	beat.tracks.forEach((item, index) => {
		const chosen = INSTRUMENTS.find((candidate) => candidate.id === item.instrument);
		if (!chosen) return;
		const track = midi.addTrack();
		track.name = chosen.label;
		track.channel = index < 9 ? index : index + 1;
		track.instrument.number = PROGRAMS[chosen.id] ?? 0;
		const level = beat.levels[`track-${index}`] ?? 100;
		if (level === 0) return;
		const names = scaleNotes(chosen.octave, beat.scale);
		order.forEach((patternIndex, bar) => {
			const rows = (beat.patterns[patternIndex] ?? beat.patterns[0]).notes[index] ?? [];
			rows.forEach((row, rowIndex) => {
				const note = midiNumber(names[rowIndex] ?? '');
				if (note === undefined) return;
				for (let step = 0; step < STEPS; step += 1) {
					if (row[step] !== '1') continue;
					track.addNote({
						midi: note,
						ticks: startOf(bar, step),
						durationTicks: TICKS_PER_STEP,
						velocity: velocityOf(level)
					});
					total += 1;
				}
			});
		});
	});

	// A track with no notes is left out of the file
	midi.tracks = midi.tracks.filter((track) => track.notes.length > 0);
	return total > 0 ? midi.toArray() : undefined;
}

// A song as the bytes of a .mid file: one track for each lane that has notes. A drums lane is on
// channel 10 (so are both of them), an instrument lane has its own channel. The notes are already
// MIDI notes, so they go in as they are; a lane's level and a note's velocity together give how
// hard it is hit. Returns undefined when the song has no notes.
export async function songToMidi(
	song: SongProject,
	title: string
): Promise<Uint8Array | undefined> {
	const { Midi } = await import('@tonejs/midi');
	const midi = new Midi();
	midi.header.setTempo(song.tempo);
	midi.header.name = title;
	// The key is not written: the library's writer stores a key signature wrongly. The notes are the
	// same in any key, and a file made elsewhere with a key is still read (see `midi-import.ts`).
	const swingTicks = Math.round((song.swing / 100) * (TICKS_PER_STEP / 2));

	let total = 0;
	let drumsLane = 0;
	let channels = 0;
	for (const lane of song.lanes) {
		const track = midi.addTrack();
		const drums = lane.kind === 'drums';
		if (drums) {
			drumsLane += 1;
			track.name = `Drums ${drumsLane}`;
			track.channel = 9;
		} else {
			const chosen = INSTRUMENTS.find((candidate) => candidate.id === lane.instrument);
			track.name = chosen?.label ?? 'Piano';
			// Channel 10 (number 9) is for the drums, so the instruments skip it
			track.channel = channels < 9 ? channels : channels + 1;
			channels += 1;
			track.instrument.number = PROGRAMS[lane.instrument ?? ''] ?? 0;
		}
		if (lane.level === 0) continue;
		for (const clip of lane.clips) {
			const content = clip.bars * STEPS;
			const end = Math.min(clip.start + clip.length, song.bars * STEPS);
			// A clip that loops plays its notes again and again until it ends; a note that would
			// start after the end of the clip, or last past it, is cut
			for (let round = 0; clip.start + round * content < end; round += 1) {
				if (round > 0 && !clip.loop) break;
				for (const note of clip.notes) {
					const at = clip.start + round * content + note.step;
					if (at >= end) continue;
					track.addNote({
						midi: note.pitch,
						ticks: at * TICKS_PER_STEP + (at % 2 === 1 ? swingTicks : 0),
						durationTicks: drums
							? TICKS_PER_STEP / 2
							: Math.min(note.length, end - at) * TICKS_PER_STEP,
						velocity: Math.min(1, (note.velocity / 127) * (lane.level / 100))
					});
					total += 1;
				}
			}
		}
	}

	// A track with no notes is left out of the file
	midi.tracks = midi.tracks.filter((track) => track.notes.length > 0);
	return total > 0 ? midi.toArray() : undefined;
}
