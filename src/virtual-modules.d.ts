// Modules that Vite makes up while it builds, so TypeScript needs to be told what they hold.
// This file has no imports or exports on purpose: that is what makes the declaration global.

// The typing texts (quotes, poems and code), made by the typingTexts plugin in vite.config.ts. Only published
// texts are in it when the site is built.
declare module 'virtual:typing-texts' {
	const texts: {
		// A quote or snippet is the file name and its number (such as en-quote-computing#3). A poem is
		// the file name, which is also the name its results are saved under.
		id: string;
		kind: 'quote' | 'poem' | 'code';
		language: string;
		// A quote's category (such as computing), and for code the kind of code (such as html)
		topic: string;
		// A poem's or snippet's title (empty for a quote), and a poem's author
		title: string;
		author: string;
		// The exact text to type. A quote is the line "Quote" - Name. A poem and code have line breaks.
		text: string;
		// Where it comes from (empty for code)
		source: string;
	}[];
	export default texts;
}

// The fingerprints of the content pages, made by the pageHashes plugin in vite.config.ts
declare module 'virtual:page-hashes' {
	const hashes: Record<string, string>;
	export default hashes;
}
