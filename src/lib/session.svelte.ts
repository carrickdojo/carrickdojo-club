// Who is looking, as far as the browser knows. Most pages are built in advance and can't know, so
// after the page loads we ask the site once (`/api/session`), and the answer comes from the sign-in
// cookie. The header and the public pages' layout both read this. The answer also holds what the
// sidebar shows, so there is no second request. The answer is kept for as long as the page stays
// open (moving between pages doesn't ask again).
//
// While we wait, a small hint saved in the browser (`member-hint` in localStorage, never sent
// anywhere) says whether this browser was signed in last time. A line in `src/app.html` reads it
// before the page is drawn, so the sidebar and header can hold their place as grey skeletons and
// nothing jumps (see `.member-*` in layout.css). It is only a hint: the answer decides.
import { resolve } from '$app/paths';
import { celebration } from '#lib/celebration.svelte.ts';
import { look } from '#lib/look.svelte.ts';
import { motion } from '#lib/motion.svelte.ts';
import { sound } from '#lib/sound.svelte.ts';
import type { AvatarConfig } from '#lib/avatar.ts';
import type { BeltId } from '#lib/belts.ts';
import type { SidebarData } from '#lib/server/sidebar.ts';

const HINT = 'member-hint';

// Saves or forgets the hint, and updates this page's own marker too
function setHint(signedIn: boolean): void {
	try {
		if (signedIn) localStorage.setItem(HINT, '1');
		else localStorage.removeItem(HINT);
	} catch {
		// Storage can be switched off; the hint is only a nicety
	}
	if (signedIn) document.documentElement.dataset.memberHint = '';
	else delete document.documentElement.dataset.memberHint;
}

class Session {
	// 'unknown' until the site answers, so a signed-in person never sees "Sign in" flash up first
	signedIn = $state<boolean | 'unknown'>('unknown');
	// The nickname, avatar and highest belt to show once signed in
	me = $state<{ nickname: string; avatar: AvatarConfig; belt?: BeltId }>();
	// What the sidebar shows (the member area's pages get theirs from the server instead)
	sidebar = $state<SidebarData>();
	#asked = false;

	// Asks the site who is looking. Safe to call more than once. If the answer doesn't come, the
	// account links just stay hidden.
	load(): void {
		if (this.#asked || typeof window === 'undefined') return;
		this.#asked = true;
		look.restoreIcons();
		fetch(resolve('/api/session'))
			.then((response) => (response.ok ? response.json() : null))
			.then(
				(
					answer: {
						signedIn: boolean;
						nickname?: string;
						avatar?: AvatarConfig;
						belt?: BeltId;
						motion?: unknown;
						sound?: unknown;
						look?: unknown;
						sidebar?: SidebarData;
					} | null
				) => {
					if (!answer) return;
					setHint(answer.signedIn);
					this.signedIn = answer.signedIn;
					if (answer.motion) motion.set(answer.motion);
					if (answer.sound) sound.set(answer.sound);
					// Only members have a look: for anyone else the club's own look is worn
					if (answer.signedIn && answer.look) look.set(answer.look, true);
					else if (!answer.signedIn) look.clear();
					if (answer.signedIn) celebration.enable();
					if (answer.sidebar) this.sidebar = answer.sidebar;
					if (answer.nickname && answer.avatar) {
						this.me = { nickname: answer.nickname, avatar: answer.avatar, belt: answer.belt };
					}
				}
			)
			.catch(() => {});
	}
}

export const session = new Session();
