// The site's own right-click menu for the places that have no menu of their own, so the browser's
// menu (Back, Save as, View source ...) never shows inside a tool. A tool puts `ownMenu` on its main
// element with a function that gives the menu for what was pressed; a text box gets Cut, Copy, Paste
// and Select all. Places that have a more exact menu (a bar, a track) open their own first, and this
// one steps aside when the event was already handled.
import type { MenuEntry } from '#lib/menu.ts';

export type OpenMenu = { x: number; y: number; label: string; entries: MenuEntry[] };

// The menu that is open now (one at a time on the page)
export const ownMenuState = $state<{ open: OpenMenu | undefined }>({ open: undefined });

export const closeOwnMenu = (): void => {
	ownMenuState.open = undefined;
};

export function openOwnMenu(x: number, y: number, label: string, entries: MenuEntry[]): void {
	if (entries.length === 0) return;
	ownMenuState.open = { x, y, label, entries };
}

// Is this a place where text is typed?
function textBox(
	element: Element | null
): HTMLInputElement | HTMLTextAreaElement | HTMLElement | undefined {
	const found = element?.closest('input, textarea, [contenteditable="true"]');
	if (found instanceof HTMLInputElement) {
		const typed = ['text', 'search', 'url', 'email', 'tel', 'number', 'password'];
		return typed.includes(found.type) ? found : undefined;
	}
	return found instanceof HTMLElement ? found : undefined;
}

// Cut, Copy, Paste and Select all for a box to type in
export function textEntries(
	box: HTMLInputElement | HTMLTextAreaElement | HTMLElement
): MenuEntry[] {
	const field =
		box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement ? box : undefined;
	const selected = field
		? (field.selectionStart ?? 0) !== (field.selectionEnd ?? 0)
		: (window.getSelection()?.toString().length ?? 0) > 0;
	const locked = field ? field.readOnly || field.disabled : false;
	const run = (command: 'cut' | 'copy' | 'selectAll'): void => {
		box.focus();
		document.execCommand(command);
	};
	return [
		{ label: 'Cut', key: 'Ctrl+X', action: () => run('cut'), off: !selected || locked },
		{ label: 'Copy', key: 'Ctrl+C', action: () => run('copy'), off: !selected },
		{
			label: 'Paste',
			key: 'Ctrl+V',
			off: locked,
			action: () => {
				box.focus();
				// The browser only lets a page read the clipboard when asked like this
				void navigator.clipboard
					?.readText()
					.then((text) => document.execCommand('insertText', false, text))
					.catch(() => undefined);
			}
		},
		'separator',
		{ label: 'Select all', key: 'Ctrl+A', action: () => run('selectAll') }
	];
}

// Put on the main element of a tool: `use:ownMenu={{ label, entries }}`. `entries` is asked when the
// menu is needed, so it always matches the tool's state.
export function ownMenu(
	node: HTMLElement,
	options: { label: string; entries: (target: Element | null) => MenuEntry[] }
): { update: (next: typeof options) => void; destroy: () => void } {
	let current = options;
	const handler = (event: MouseEvent): void => {
		const target = event.target instanceof Element ? event.target : null;
		// Only inside this tool. A more exact menu (the bars, a track) already took this one.
		if (!target || !node.contains(target) || event.defaultPrevented) return;
		event.preventDefault();
		const box = textBox(target);
		openOwnMenu(
			event.clientX,
			event.clientY,
			box ? 'Text menu' : current.label,
			box ? textEntries(box) : current.entries(target)
		);
	};
	// Listens on the document, after the page's own handlers (Svelte hands `contextmenu` events to
	// its handlers from the top of the page), so a more exact menu has had its turn first
	document.addEventListener('contextmenu', handler);
	return {
		update: (next) => (current = next),
		destroy: () => document.removeEventListener('contextmenu', handler)
	};
}
