// Sharing a look. A share code is the look's choices (colours, fonts, icons, art, shape, text size)
// written as a short piece of text, so a member can give it to a friend. It holds nothing about the
// member: no name, email or account. Whatever arrives is run through `cleanLook`, so a made-up or
// damaged code can never do more than pick from the site's own fixed lists, and a look that would be
// hard to read is cut back. Used by the browser only.
import { cleanLook, type Look } from '#lib/look.ts';

const VERSION = 'v1';
// A look with every colour changed is well under this; anything longer is not a share code
const MAX_CODE = 3000;

// Look -> "v1.<letters and numbers>"
export function makeShareCode(look: Look): string {
	const json = JSON.stringify(cleanLook(look));
	const base64 = btoa(json).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
	return `${VERSION}.${base64}`;
}

// A pasted code or a whole link -> a cleaned look, or nothing if it is not a share code
export function readShareCode(text: string): Look | undefined {
	let code = text.trim();
	const at = code.indexOf('look=');
	if (at !== -1) code = decodeURIComponent(code.slice(at + 5).split(/[&#\s]/)[0] ?? '');
	if (code.length > MAX_CODE || !code.startsWith(`${VERSION}.`)) return undefined;
	const body = code.slice(VERSION.length + 1);
	if (!/^[A-Za-z0-9_-]+$/.test(body)) return undefined;
	try {
		const padded = body.replaceAll('-', '+').replaceAll('_', '/');
		const json = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
		const parsed: unknown = JSON.parse(json);
		if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined;
		return cleanLook(parsed);
	} catch {
		return undefined;
	}
}
