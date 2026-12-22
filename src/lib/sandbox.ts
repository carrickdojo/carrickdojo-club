// Running members' code safely. This file builds the little web page ("document") that goes inside
// the sandbox frame. It holds no secrets, and it is used by `SandboxFrame.svelte`.
//
// How the sandbox keeps the site safe (the frame itself is in SandboxFrame.svelte):
// 1. The iframe has `sandbox="allow-scripts"` and no `allow-same-origin`, so the code runs in a
//    throwaway origin of its own. It cannot read the site's cookies or storage, or touch the page.
// 2. The first thing in the document is a Content Security Policy (CSP). It tells the browser to
//    refuse every network request, so the code cannot send anything anywhere.
// 3. The only way out is `postMessage`, which the page uses to show what the code printed.
import { FONT_HOST, localFonts } from '#lib/fonts.ts';
import { IMAGE_HOST } from '#lib/images.ts';
import { MAX_PROJECT_BYTES } from '#lib/projects.ts';
import { SOUND_HOST } from '#lib/sound-library.ts';

// The policy. `default-src 'none'` blocks everything, then we allow back only what a small
// project needs: its own inline scripts and styles, and pictures, sounds and fonts that are
// inside the code itself (`data:` and `blob:`). The exceptions are pictures from our own image
// library (`IMAGE_HOST`), sounds from our own sound library (`SOUND_HOST`) and fonts from this
// site's own `/fonts` folder (`origin`), which are only ever shown or played. There is no other network (`connect-src` falls back to 'none'), no forms, and no
// `<base>` tag.
const policy = (origin: string) =>
	[
		"default-src 'none'",
		"script-src 'unsafe-inline'",
		"style-src 'unsafe-inline'",
		`img-src data: blob: ${IMAGE_HOST}`,
		`media-src data: blob: ${SOUND_HOST}`,
		`font-src data: ${origin}`,
		"form-action 'none'",
		"base-uri 'none'"
	].join('; ');

// A few lines that run first inside the frame. They copy what the code prints (console.log and
// friends) and its errors to the page around the frame. `'*'` is needed because the frame has no
// real origin. The page checks that a message really came from its frame.
const BRIDGE = `(function () {
	function text(value) {
		if (typeof value === 'string') return value;
		try { return JSON.stringify(value); } catch (e) { return String(value); }
	}
	function send(level, parts, line) {
		try { parent.postMessage({ sandbox: true, level: level, text: parts.map(text).join(' '), line: line }, '*'); } catch (e) {}
	}
	['log', 'info', 'warn', 'error'].forEach(function (level) {
		var original = console[level];
		console[level] = function () {
			send(level, [].slice.call(arguments));
			original.apply(console, arguments);
		};
	});
	addEventListener('error', function (event) { send('error', [event.message], event.lineno); });
	addEventListener('unhandledrejection', function (event) { send('error', ['Unhandled: ' + text(event.reason)]); });
})();`;

// Everything before the member's code. The code starts on the line after this, which matters when an
// error says "line 12": the member's own line is that number minus `CODE_START_LINE - 1`.
const prefix = (origin: string) =>
	'<!doctype html><html><head>' +
	`<meta http-equiv="Content-Security-Policy" content="${policy(origin)}">` +
	`<script>${BRIDGE}</script></head><body>`;
export const CODE_START_LINE = prefix(FONT_HOST).split('\n').length;

// Builds the page that goes into the frame: the policy first, then our lines, then the member's code.
// `origin` is the address the site is running on, where the fonts come from. Returns undefined if
// the code is bigger than a project may be.
export function buildSrcdoc(code: string, origin: string): string | undefined {
	if (new TextEncoder().encode(code).length > MAX_PROJECT_BYTES) return undefined;
	return prefix(origin) + localFonts(code, origin);
}

// What the page keeps of a message from the frame. Anything that is not a plain console line is dropped.
// `line` is the line in the whole page where an error happened, when the browser says.
export type SandboxLine = {
	level: 'log' | 'info' | 'warn' | 'error';
	text: string;
	line?: number;
};

export function toLine(data: unknown): SandboxLine | undefined {
	if (typeof data !== 'object' || data === null) return undefined;
	const { sandbox, level, text, line } = data as Record<string, unknown>;
	if (sandbox !== true || typeof text !== 'string') return undefined;
	if (level !== 'log' && level !== 'info' && level !== 'warn' && level !== 'error')
		return undefined;
	return {
		level,
		text: text.slice(0, 2000),
		line: typeof line === 'number' && line > 0 ? Math.floor(line) : undefined
	};
}
