// A small, safe markdown-to-HTML converter for the review screen. A reviewer needs to read a page's
// text even when the page is not published, so the server fetches the page's source and this turns
// it into HTML. It is not a full markdown engine: it handles what our pages use (headings,
// paragraphs, lists, tables, code, quotes, links, bold, italic and `:::` callout blocks) and shows
// anything else as plain text. Every piece of text is escaped first, so nothing in a page can add
// markup or run a script here. Pictures are never loaded: only their description is shown.

// Makes text safe to put inside HTML
function escape(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

// Only these kinds of address become links. Anything else (such as `javascript:`) stays as text.
function safeAddress(address: string): boolean {
	return /^(https?:\/\/|mailto:|\/|#)/i.test(address.trim());
}

// Bold, italic, code and links inside one line of text
function inline(text: string): string {
	// Code spans first, so nothing inside them is changed. They are swapped for markers and put
	// back at the end.
	const codes: string[] = [];
	let out = text.replace(/`([^`]+)`/g, (_match, code: string) => {
		codes.push(`<code>${escape(code)}</code>`);
		return `\uE000${codes.length - 1}\uE000`;
	});
	out = escape(out);
	// Pictures: show only the description
	out = out.replace(/!\[([^\]]*)\]\([^)]*\)/g, (_match, alt: string) => `[picture: ${alt}]`);
	out = out.replace(
		/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g,
		(_match, label, address) => {
			const url = String(address).replaceAll('&amp;', '&');
			if (!safeAddress(url)) return label as string;
			const external = /^https?:/i.test(url);
			return `<a href="${escape(url)}"${external ? ' target="_blank" rel="noreferrer noopener"' : ''}>${label as string}</a>`;
		}
	);
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
	out = out.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
	out = out.replace(/(^|[^_\w])_([^_\s][^_]*)_(?!\w)/g, '$1<em>$2</em>');
	return out.replace(/\uE000(\d+)\uE000/g, (_match, index: string) => codes[Number(index)] ?? '');
}

// Takes the `---` block off the top of a page
export function withoutFrontMatter(source: string): string {
	const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(source);
	return match ? source.slice(match[0].length) : source;
}

const listItem = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

// One list, possibly with lists inside it. `lines` are consecutive list lines. Returns the HTML.
function renderList(lines: string[]): string {
	type Node = { text: string; children: string[] };
	const first = listItem.exec(lines[0] ?? '');
	const baseIndent = first?.[1]?.length ?? 0;
	const ordered = /\d/.test(first?.[2] ?? '');
	const items: Node[] = [];
	for (const line of lines) {
		const match = listItem.exec(line);
		if (match && (match[1]?.length ?? 0) <= baseIndent)
			items.push({ text: match[3] ?? '', children: [] });
		else if (items.length > 0) items[items.length - 1]?.children.push(line);
	}
	const tag = ordered ? 'ol' : 'ul';
	const body = items
		.map((item) => {
			const nested = item.children.filter((line) => listItem.test(line));
			return `<li>${inline(item.text)}${nested.length > 0 ? renderList(nested) : ''}</li>`;
		})
		.join('');
	return `<${tag}>${body}</${tag}>`;
}

// A table row split into its cells
function cells(row: string): string[] {
	return row
		.trim()
		.replace(/^\|/, '')
		.replace(/\|$/, '')
		.split('|')
		.map((cell) => cell.trim());
}

// Turns the lines of a page (or of a callout inside a page) into HTML blocks
function blocks(lines: string[]): string {
	const html: string[] = [];
	let index = 0;
	while (index < lines.length) {
		const line = lines[index] ?? '';

		if (line.trim() === '') {
			index++;
			continue;
		}

		// A fenced block of code
		const fence = /^\s*(```+|~~~+)/.exec(line);
		if (fence) {
			const code: string[] = [];
			index++;
			while (index < lines.length && !(lines[index] ?? '').trim().startsWith(fence[1] ?? '```')) {
				code.push(lines[index] ?? '');
				index++;
			}
			index++;
			html.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`);
			continue;
		}

		// A callout: `:::warning[Title]` up to `:::`
		const callout = /^:::\s*([\w-]+)?(?:\[(.*)\])?\s*$/.exec(line.trim());
		if (callout && callout[1]) {
			const inner: string[] = [];
			let depth = 1;
			index++;
			while (index < lines.length) {
				const current = (lines[index] ?? '').trim();
				if (/^:::\s*[\w-]+/.test(current)) depth++;
				else if (current === ':::' && --depth === 0) break;
				inner.push(lines[index] ?? '');
				index++;
			}
			index++;
			const title = callout[2] ?? callout[1];
			html.push(
				`<aside class="callout"><p class="callout-title">${escape(title)}</p>${blocks(inner)}</aside>`
			);
			continue;
		}

		const heading = /^(#{1,6})\s+(.*)$/.exec(line);
		if (heading) {
			const level = heading[1]?.length ?? 1;
			html.push(`<h${level}>${inline(heading[2] ?? '')}</h${level}>`);
			index++;
			continue;
		}

		if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
			html.push('<hr />');
			index++;
			continue;
		}

		if (line.trimStart().startsWith('>')) {
			const quote: string[] = [];
			while (index < lines.length && (lines[index] ?? '').trimStart().startsWith('>')) {
				quote.push((lines[index] ?? '').replace(/^\s*>\s?/, ''));
				index++;
			}
			html.push(`<blockquote>${blocks(quote)}</blockquote>`);
			continue;
		}

		// A table: a row of cells, then a row of dashes
		if (line.includes('|') && /^\s*\|?\s*:?-{2,}/.test(lines[index + 1] ?? '')) {
			const head = cells(line);
			index += 2;
			const rows: string[][] = [];
			while (index < lines.length && (lines[index] ?? '').includes('|')) {
				rows.push(cells(lines[index] ?? ''));
				index++;
			}
			html.push(
				`<table><thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows
					.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`)
					.join('')}</tbody></table>`
			);
			continue;
		}

		if (listItem.test(line)) {
			// The lines of one list. A blank line may sit between items, but a different kind of list
			// (numbered after bulleted, or the other way round) starts a new one.
			const list: string[] = [];
			const ordered = /\d/.test(listItem.exec(line)?.[2] ?? '');
			while (index < lines.length) {
				const current = lines[index] ?? '';
				if (current.trim() === '') {
					const next = listItem.exec(lines[index + 1] ?? '');
					if (!next || /\d/.test(next[2] ?? '') !== ordered) break;
				} else if (listItem.test(current) || /^\s+\S/.test(current)) {
					list.push(current);
				} else break;
				index++;
			}
			html.push(renderList(list));
			continue;
		}

		// A paragraph: lines up to the next blank line or the start of another kind of block
		const paragraph: string[] = [];
		while (
			index < lines.length &&
			(lines[index] ?? '').trim() !== '' &&
			!/^(#{1,6}\s|\s*```|\s*~~~|:::|\s*>)/.test(lines[index] ?? '') &&
			!listItem.test(lines[index] ?? '')
		) {
			paragraph.push((lines[index] ?? '').trim());
			index++;
		}
		if (paragraph.length === 0) {
			paragraph.push((lines[index] ?? '').trim());
			index++;
		}
		html.push(`<p>${inline(paragraph.join(' '))}</p>`);
	}
	return html.join('\n');
}

/** Turns the text of a page (the text below its front matter) into safe HTML */
export function renderBody(body: string): string {
	return blocks(body.replaceAll('\r\n', '\n').split('\n'));
}

/** Turns the markdown source of a whole page file into safe HTML for the review screen */
export function renderMarkdown(source: string): string {
	return renderBody(withoutFrontMatter(source));
}
