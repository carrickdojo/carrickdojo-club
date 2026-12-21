// The pictures an achievement can use. Each icon is a list of paths on a 24 by 24 grid, drawn as
// lines in the current text colour. A path is a recipe for a line, e.g. "M8 20h8" means "move to
// 8,20, then draw 8 across". This is a plain .js file so both the site (AchievementIcon.svelte)
// and the content check (scripts/check-content.mjs) can read it. To add an icon, add a line here.

/** @type {Record<string, string[]>} */
export const ICONS = {
	star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
	trophy: [
		'M8 4h8v5a4 4 0 0 1-8 0V4z',
		'M8 6H4v1a3 3 0 0 0 4 3',
		'M16 6h4v1a3 3 0 0 1-4 3',
		'M12 13v4',
		'M8 20h8',
		'M10 17h4'
	],
	bug: [
		'M9 9a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V9z',
		'M5 9l4 2',
		'M19 9l-4 2',
		'M5 15l4-2',
		'M19 15l-4-2',
		'M10 6L8 3',
		'M14 6l2-3'
	],
	rocket: [
		'M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9z',
		'M9 15l-3 3',
		'M15 15l3 3',
		'M12 8.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z',
		'M12 18v3'
	],
	lightbulb: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3 11.2V16h6v-1.8A6 6 0 0 0 12 3z'],
	heart: ['M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'],
	puzzle: ['M5 9h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3H5v-4a2 2 0 1 0 0-4V9z'],
	shield: ['M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z', 'M9 12l2 2 4-4'],
	code: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M14 5l-4 14'],
	music: [
		'M9 18V6l10-2v12',
		'M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
		'M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z'
	],
	game: [
		'M6 8h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 13H9l-1.6 1.8A3 3 0 0 1 2 13v-1a4 4 0 0 1 4-4z',
		'M7 11v3',
		'M5.5 12.5h3',
		'M16 11.5h.01',
		'M18 13.5h.01'
	],
	terminal: ['M3 5h18v14H3z', 'M7 9l3 3-3 3', 'M12 15h5'],
	paint: [
		'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5-4-10-9-10z',
		'M7.5 11h.01',
		'M10 7.5h.01',
		'M14.5 7.5h.01'
	]
};
