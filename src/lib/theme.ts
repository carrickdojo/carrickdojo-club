// The day and night themes. The colours are in src/routes/layout.css. A theme is chosen by putting
// `data-theme="day"` or `data-theme="night"` on the <html> element. With nothing chosen, the site
// follows the computer's own setting. The choice is kept in the browser (local storage, under the
// name `theme`) and is applied by a small script in src/app.html before the page is drawn.

export type Theme = 'day' | 'night';

// The theme being shown right now, whether it was chosen or comes from the computer's setting
export function currentTheme(): Theme {
	const chosen = document.documentElement.dataset.theme;
	if (chosen === 'day' || chosen === 'night') return chosen;
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
}

// Switches to a theme and remembers it. If the browser won't store it, the switch still works
// until the page is reloaded.
export function setTheme(theme: Theme): void {
	document.documentElement.dataset.theme = theme;
	try {
		localStorage.setItem('theme', theme);
	} catch {
		// Storage is blocked: nothing to do
	}
}

// Forgets the saved choice, so the site follows the computer's setting again
export function clearTheme(): void {
	delete document.documentElement.dataset.theme;
	try {
		localStorage.removeItem('theme');
	} catch {
		// Storage is blocked: nothing to forget
	}
}
