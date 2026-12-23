// What a right-click menu is made of. Every tool builds its menu as a list of these and gives it to
// `ContextMenu.svelte`, so every menu on the site looks and behaves the same.
//
// The standard order, so people find things in the same place in every tool:
//   1. The main thing to do with what was clicked (open it, put something there)
//   2. Copy, Duplicate, Clear, Delete
//   3. Changes to its contents (reverse, flip, move ...), under a small heading
//   4. The tool's own extras
// Every item must also be possible without a right-click: a button on the page, and the menu itself
// opens from the keyboard (the Menu key, or Shift and F10) and from a long press on a touch screen.
import type { IconName } from '#lib/icons/lucide.ts';

export type MenuItem = {
	label: string;
	// A small picture in front of the words (optional)
	icon?: IconName;
	// The keyboard shortcut, shown at the end of the line (optional)
	key?: string;
	action: () => void;
	// Greyed out and cannot be chosen
	off?: boolean;
	// Something that cannot be taken back easily (shown in red)
	danger?: boolean;
};

export type MenuEntry = MenuItem | 'separator' | { heading: string };
