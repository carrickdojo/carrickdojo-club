// A "web page" project: its HTML, CSS and JavaScript, and how they become one page to run in the
// sandbox. Used by the server (checking what is saved) and the browser (the editor).
import { dataTooBig } from '#lib/projects.ts';
import { CODE_START_LINE, type SandboxLine } from '#lib/sandbox.ts';

// What a web page project stores
export type WebPageData = { html: string; css: string; js: string };

// The page a new web page project starts with. It works as soon as you press Run.
export const STARTER: WebPageData = {
	html: '<h1>Hello, ninja!</h1>\n<p>Press the button.</p>\n<button id="go">Click me</button>',
	css: 'body {\n  font-family: sans-serif;\n  text-align: center;\n  padding: 1rem;\n}\n\nbutton {\n  font-size: 1.2rem;\n  padding: 0.5rem 1rem;\n}',
	js: "const button = document.getElementById('go');\n\nbutton.addEventListener('click', () => {\n  console.log('You clicked the button!');\n  button.textContent = 'Clicked!';\n});"
};

// Makes saved or submitted data safe to use: three pieces of text, and nothing else. Anything
// missing or not text becomes empty, so a damaged project still opens.
export function cleanWebPage(value: unknown): WebPageData {
	const record =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	const text = (key: string): string => (typeof record[key] === 'string' ? record[key] : '');
	return { html: text('html'), css: text('css'), js: text('js') };
}

// A page ready to go in the sandbox, and where the JavaScript starts inside it. `jsFirstLine` is the
// line of the page where the first line of the JavaScript is, so an error can be shown against the
// member's own JavaScript line.
export type BuiltPage = { code: string; jsFirstLine: number };

const lines = (text: string): number => text.split('\n').length;

// Puts the three pieces together: style, then HTML, then script (so the HTML exists when the script
// runs). A "</script" or "</style" typed inside the code would end the block early, so it is
// written in a form that means the same thing and cannot do that.
export function buildPage(data: WebPageData): BuiltPage {
	const css = data.css.replace(/<\/style/gi, '<\\/style');
	const js = data.js.replace(/<\/script/gi, '<\\/script');
	return {
		code: `<style>\n${css}\n</style>\n${data.html}\n<script>\n${js}\n</script>`,
		// <style> is line 1, the CSS follows, then </style>, the HTML, and <script>
		jsFirstLine: 4 + lines(data.css) + lines(data.html)
	};
}

// Turns a browser's error into words a beginner can use. Browsers word these differently, so each
// pattern matches the common forms. The original message stays in brackets, because it is useful.
const HINTS: [RegExp, (match: RegExpMatchArray) => string][] = [
	[
		/(\w+) is not defined/,
		(match) =>
			`"${match[1]}" is not defined. Check the spelling, and that you made it with let or const first.`
	],
	[
		/is not a function/,
		() => 'You used something as a function that is not one. Check the name and the spelling.'
	],
	[
		/(?:cannot read propert|can't access property|null|undefined)/i,
		() =>
			'You used something that does not exist yet. If it comes from document.getElementById or querySelector, check that the id or class matches your HTML.'
	],
	[
		/unexpected token|unexpected end|expected expression|missing \)|invalid or unexpected|unterminated/i,
		() => 'There is a typo in the code, such as a missing bracket or quote.'
	]
];

export function friendlyError(message: string): string {
	const plain = message.replace(/^Uncaught\s+/, '');
	for (const [pattern, hint] of HINTS) {
		const match = plain.match(pattern);
		if (match) return `${hint(match)} (${plain})`;
	}
	return plain;
}

// The words to show in the console for a line from the sandbox. An error gets its JavaScript line
// number when it happened inside the member's JavaScript.
export function describeLine(line: SandboxLine, jsFirstLine: number): string {
	if (line.level !== 'error') return line.text;
	const text = friendlyError(line.text);
	if (!line.line) return text;
	const jsLine = line.line - (CODE_START_LINE - 1) - jsFirstLine + 1;
	return jsLine >= 1 ? `JavaScript, line ${jsLine}: ${text}` : text;
}

// True if the three pieces together are more than a project may hold. The database checks too, but
// this lets us say so before sending.
export function tooBig(data: WebPageData): boolean {
	return dataTooBig(data);
}
