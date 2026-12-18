// Makes a DRAFT snippet from a web page, for a mentor to look over. Run it by hand:
//
//   pnpm run snippets:import <address or file> [--select "<css selector word>"] [--id my-id] [--title "My title"]
//
// Example:  pnpm run snippets:import https://carrickdojo.com/ --id club-home --title "CarrickDojo home"
//
// What it does: reads the page (a web address or a file on this computer), takes the CSS (the style
// blocks, and linked style sheets on the same site), and the HTML of the <body>. It removes scripts
// and pictures (members can't upload, and the sandbox has no network), changes links to "#", then
// PRINTS a JSON entry. It writes nothing. Look at it, remove people's names and anything private,
// trim it down, and paste it into the "snippets" list in src/content/snippets.json. The build then
// checks it.
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (name) => {
	const at = args.indexOf(`--${name}`);
	return at === -1 ? undefined : args[at + 1];
};
const source = args.find(
	(arg, index) => !arg.startsWith('--') && !args[index - 1]?.startsWith('--')
);
if (!source) {
	console.error('Give a web address or a file: pnpm run snippets:import <address or file>');
	process.exit(1);
}
const isUrl = /^https?:\/\//.test(source);

async function read(address) {
	if (!isUrl) return readFileSync(address, 'utf8');
	const response = await fetch(address);
	if (!response.ok) throw new Error(`${address}: ${response.status}`);
	return response.text();
}

const page = await read(source);
const notes = [];

// CSS: style blocks, then stylesheets linked from the same site. A style sheet that @imports others
// (like our main.css) has them read too, and put in its place, up to 3 levels deep.
const sameSite = (address) => isUrl && address.origin === new URL(source).origin;
async function sheet(address, depth = 0) {
	let text = (await read(address.href)).trim();
	if (depth >= 3) return text;
	for (const found of [...text.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)["']?\)?[^;]*;/g)]) {
		const inner = new URL(found[1], address);
		let replacement = '';
		if (sameSite(inner)) {
			try {
				replacement = await sheet(inner, depth + 1);
			} catch (err) {
				notes.push(`Could not read ${found[1]}: ${err.message}`);
			}
		} else notes.push(`Skipped an @import that is not on the same site: ${found[1]}`);
		text = text.replace(found[0], replacement);
	}
	return text;
}

let css = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1].trim());
for (const link of page.matchAll(/<link\b[^>]*>/gi)) {
	const tag = link[0];
	if (!/rel=["']?stylesheet/i.test(tag)) continue;
	const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
	if (!href) continue;
	const address = isUrl ? new URL(href, source) : undefined;
	if (!address || !sameSite(address)) {
		notes.push(`Skipped a style sheet that is not on the same site: ${href}`);
		continue;
	}
	try {
		css.push(await sheet(address));
	} catch (err) {
		notes.push(`Could not read ${href}: ${err.message}`);
	}
}
// Fonts and background pictures are files the sandbox can't load, so they are taken out
const before = css.join('\n\n');
css = before
	.replace(/@font-face\s*\{[^}]*\}/g, '')
	.replace(
		/[^{};]*background(?:-image)?\s*:[^;{}]*url\((?!\s*["']?(?:data:|#))[^)]*\)[^;}]*;?/g,
		''
	)
	.replace(/url\(\s*["']?(?!data:|#)[^)]*\)/g, 'none');
if (css !== before)
	notes.push('Took out fonts and background pictures (the sandbox can not load files).');

// HTML: the body, without scripts, pictures and anything that loads from the network
let html = page.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? page;
const count = (pattern) => (html.match(pattern) ?? []).length;
const scripts = count(/<script[\s\S]*?<\/script>/gi);
const pictures = count(/<img\b[^>]*>/gi);
html = html
	.replace(/<script[\s\S]*?<\/script>/gi, '')
	.replace(
		/<(?:noscript|iframe|video|audio|object|embed)[\s\S]*?<\/(?:noscript|iframe|video|audio|object|embed)>/gi,
		''
	)
	.replace(/<img\b[^>]*>/gi, '')
	.replace(/\s(?:href|src)=["']https?:[^"']*["']/gi, ' href="#"')
	.replace(/\shref=["'][^"'#][^"']*["']/gi, ' href="#"')
	.replace(/\s(?:on\w+)=["'][^"']*["']/gi, '')
	.trim();
if (scripts) notes.push(`Removed ${scripts} script(s).`);
if (pictures)
	notes.push(`Removed ${pictures} picture(s). Add an SVG drawing instead if one is needed.`);
if (/\b[A-Z][a-z]+ [A-Z][a-z]+\b/.test(html))
	notes.push("Check the text for people's names, and remove them.");
if (html.length > 24000)
	notes.push(`The HTML is ${html.length} characters: the most is 24000. Trim it.`);
if (css.length > 24000)
	notes.push(`The CSS is ${css.length} characters: the most is 24000. Trim it.`);

const entry = {
	id: flag('id') ?? 'my-snippet',
	title: flag('title') ?? 'My snippet',
	description: 'Describe it in one short line.',
	category: 'parts',
	kind: 'snippet',
	html,
	css
};
console.log(JSON.stringify(entry, null, '\t'));
for (const note of notes) console.error(`NOTE: ${note}`);
console.error('NOTE: This is only a draft. Read it, then paste it into src/content/snippets.json.');
