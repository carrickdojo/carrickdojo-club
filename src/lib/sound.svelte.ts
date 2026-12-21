// What the browser knows about sound: the member's settings (once the header has asked the site) and
// the one place sounds are played. Anything that makes a sound calls `sound.play('<part>', '<id>')`
// with the sound's ID from the sound library (src/content/sounds.json). The settings are in
// `src/lib/sound.ts`. Browsers only allow sound after the person has clicked or tapped the page, so
// a refused sound is dropped quietly.
import { cleanSound, DEFAULT_SOUND, type SoundAspect, type SoundSettings } from '#lib/sound.ts';
import { findSound, soundUrl } from '#lib/sounds.ts';

class SoundState {
	settings = $state<SoundSettings>({ ...DEFAULT_SOUND });

	set(value: unknown): void {
		this.settings = cleanSound(value);
	}

	// Plays a library sound if this part of the site may make sound. `scale` makes it quieter (0 to 1).
	play(aspect: SoundAspect, id: string, scale = 1): void {
		if (typeof Audio === 'undefined') return;
		const sound = findSound(id);
		const volume = (this.settings.volume / 100) * scale;
		if (!sound || this.settings[aspect] !== 'on' || volume <= 0) return;
		const audio = new Audio(soundUrl(sound.file));
		audio.volume = Math.min(1, volume);
		audio.play().catch(() => {});
	}

	// Plays a sound at a chosen volume (0 to 100), whatever the settings say. For the volume slider
	// on the account page, so a member can hear the volume before saving it.
	preview(id: string, percent: number): void {
		if (typeof Audio === 'undefined') return;
		const sound = findSound(id);
		if (!sound || percent <= 0) return;
		const audio = new Audio(soundUrl(sound.file));
		audio.volume = Math.min(1, percent / 100);
		audio.play().catch(() => {});
	}
}

export const sound = new SoundState();
