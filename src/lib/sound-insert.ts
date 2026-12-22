// Puts a library sound into a member's web page. The sound is a file in the library, so the page only
// needs its address (the sandbox allows sounds from the library's address and nowhere else, see
// sandbox.ts). The page gets an <audio> and a button that plays it, plus a comment that says who made
// the sound and under which licence, so the credit travels with it.
import { isLicense, licenseInfo } from '#lib/projects.ts';
import { librarySoundUrl, type LibrarySound } from '#lib/sound-library.ts';

// Safe to put in a page as text or in a quoted word
const escapeHtml = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A name for the sound that is safe as an HTML id, and not already used in the page
export function soundId(title: string, page: string): string {
	const base =
		'sound-' +
		(title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'x');
	let id = base;
	for (let n = 2; page.includes(`id="${id}"`); n++) id = `${base}-${n}`;
	return id;
}

// The HTML to put in the page. `page` is the HTML that is there now (to keep the id unique).
export function soundHtml(item: LibrarySound, page: string): string {
	const id = soundId(item.title, page);
	const title = escapeHtml(item.title);
	const maker = item.credit ? `by ${escapeHtml(item.credit)}, ` : '';
	const licence = isLicense(item.licence) ? licenseInfo(item.licence).label : item.licence;
	// A comment may not hold two dashes in a row
	const note = `Sound: ${title}, ${maker}${escapeHtml(licence)}`.replace(/--+/g, '-');
	return [
		`<!-- ${note} -->`,
		`<audio id="${id}" src="${librarySoundUrl(item.file)}" preload="none"></audio>`,
		`<button onclick="document.getElementById('${id}').play()" title="${escapeHtml(item.description)}">▶ ${title}</button>`
	].join('\n');
}
