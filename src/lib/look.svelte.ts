// The member's look, in the browser. The site sends it once with the answer to "who is signed in?"
// (see session.svelte.ts). It is worn by setting CSS variables on the <html> element (the names are
// in layout.css), only the ones that differ from the club's own look. A copy of the worked-out
// variables is kept in local storage (`look`, never sent anywhere) so a line in src/app.html can put
// it on before the page is drawn and nothing flashes. Only members have a look: when the site says
// nobody is signed in, the copy is thrown away.
import {
	cleanLook,
	compileLook,
	DEFAULT_LOOK,
	LOOK_VARIABLES,
	type Compiled,
	type Look
} from '#lib/look.ts';
import { icons } from '#lib/icons.svelte.ts';
import { currentTheme, type Theme } from '#lib/theme.ts';

const KEY = 'look';

class LookState {
	// The look saved on the member's profile
	saved = $state<Look>(DEFAULT_LOOK);
	// True while the Look page is showing a look that is not saved yet
	#previewing = false;
	// Day or night, whichever is showing, so the Look page can show the right colours
	mode = $state<Theme>('day');
	#worn: Compiled = { day: {}, night: {} };
	#started = false;

	// Watches for the day or night button, and for the computer changing its own setting, so the
	// right half of the look is worn. Safe to call more than once.
	#start(): void {
		if (typeof window === 'undefined' || this.#started) return;
		this.#started = true;
		const again = () => this.#wear(this.#worn);
		new MutationObserver(again).observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme']
		});
		window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', again);
	}

	// Puts a worked-out look on the page, for the mode showing now, and forgets any older one
	#wear(compiled: Compiled): void {
		if (typeof document === 'undefined') return;
		this.#worn = compiled;
		this.mode = currentTheme();
		const style = document.documentElement.style;
		for (const name of LOOK_VARIABLES) style.removeProperty(name);
		for (const [name, value] of Object.entries(compiled[this.mode])) style.setProperty(name, value);
		if (compiled.radius) style.setProperty('--radius', compiled.radius);
		for (const [name, value] of Object.entries(compiled.fonts ?? {}))
			style.setProperty(name, value);
		if (compiled.textSize) style.setProperty('--text-size', compiled.textSize);
		const root = document.documentElement;
		if (compiled.art) {
			root.dataset.art = compiled.art.pattern;
			style.setProperty('--art-strength', compiled.art.strength);
		} else delete root.dataset.art;
		icons.use(compiled.icons ?? 'lucide');
	}

	// The site's answer: this is the saved look. Wear it and keep a copy for the next page load.
	// `keepPreview` is for the answer that arrives after a page has loaded: when the Look page is
	// already showing a look to try (for example from a shared link), the answer is remembered but
	// does not replace it.
	set(value: unknown, keepPreview = false): void {
		this.#start();
		this.saved = cleanLook(value);
		const compiled = compileLook(this.saved);
		if (!(keepPreview && this.#previewing)) this.#wear(compiled);
		try {
			localStorage.setItem(KEY, JSON.stringify(compiled));
		} catch {
			// Storage is blocked: the look still works until the page is reloaded
		}
	}

	// Starts loading the member's icon set from the browser's copy, before the site has answered, so
	// the icons swap as early as the page is up. (Colours and fonts are put on by src/app.html.)
	restoreIcons(): void {
		try {
			if (localStorage.getItem('member-hint') !== '1') return;
			const copy: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			const saved = typeof copy === 'object' && copy !== null ? (copy as { icons?: unknown }) : {};
			const id = cleanLook({ icons: saved.icons }).icons;
			if (id !== 'lucide') icons.use(id);
		} catch {
			// No copy, or storage is blocked: icons wait for the site's answer
		}
	}

	// Wears a look without saving it, for the Look page's live preview
	preview(look: Look): void {
		this.#start();
		this.#previewing = true;
		this.#wear(compileLook(look));
	}

	// Goes back to the saved look (when leaving the Look page without saving)
	revert(): void {
		this.#previewing = false;
		this.#wear(compileLook(this.saved));
	}

	// Nobody is signed in: wear the club's own look and forget the copy
	clear(): void {
		this.saved = DEFAULT_LOOK;
		this.#wear({ day: {}, night: {} });
		this.forgetCopy();
	}

	// Forgets only the copy kept in this browser (the saved look stays on the profile)
	forgetCopy(): void {
		try {
			localStorage.removeItem(KEY);
		} catch {
			// Storage is blocked: nothing to forget
		}
	}
}

export const look = new LookState();
