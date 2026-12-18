// Help mode for tools. When it is on, pointing at (or tabbing to) a control shows what it does in
// the tool's help line. The choice is kept in this browser only, like the theme.
const KEY = 'help';

class Help {
	on = $state(false);
	// What the help line says now: the text of the control being pointed at
	text = $state('');

	// Reads the saved choice. Call it once when a tool starts in the browser.
	init(): void {
		try {
			this.on = localStorage.getItem(KEY) === 'on';
		} catch {
			// Storage is blocked: help starts off
		}
	}

	setOn(value: boolean): void {
		this.on = value;
		if (!value) this.text = '';
		try {
			if (value) localStorage.setItem(KEY, 'on');
			else localStorage.removeItem(KEY);
		} catch {
			// Storage is blocked: the switch still works until the page is reloaded
		}
	}
}

export const help = new Help();

// Put these on any control (`{...helpAttrs('What it does')}`) to give it help text. Pointer and
// keyboard focus both show it. A control that already has pointer handlers of its own (such as a
// tooltip trigger) should be wrapped in an element that gets these instead.
export function helpAttrs(text: string) {
	const show = (): void => {
		if (help.on) help.text = text;
	};
	const hide = (): void => {
		help.text = '';
	};
	return { onpointerenter: show, onfocusin: show, onpointerleave: hide, onfocusout: hide };
}
