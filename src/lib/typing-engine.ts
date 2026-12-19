// The typing tests: making the text to type, and working out how well someone did. It is plain
// functions with no browser or database code, so it is easy to test. The screen that uses it is
// TypingPractice.svelte.
//
// How a test works, in plain words:
// - The text is a row of random words from the chosen language (src/content/typing-words.json).
// - The ninja types straight through. A wrong letter is marked, but the cursor carries on, and
//   Backspace takes letters back.
// - Speed counts only letters that are right at the end. "Raw" speed counts everything typed.
// - Accuracy counts every key pressed, so a mistake that is fixed later still counts as a mistake.
import data from '../content/typing-words.json';

export type TypingLanguage = 'en' | 'ga' | 'fr' | 'uk';

export const WORDS: Record<TypingLanguage, string[]> = {
	en: data.en,
	ga: data.ga,
	fr: data.fr,
	uk: data.uk
};

// Marks that can follow a word when "punctuation" is on
const MARKS = [',', '.', '?', '!', ';'];

// How many words a timed test starts with. It is more than anyone can type in two minutes.
export const TIMED_WORDS = 200;

export type TextOptions = {
	language: TypingLanguage;
	// How many words
	count: number;
	punctuation: boolean;
	numbers: boolean;
};

// Makes the text for a test. `random` gives a number from 0 up to (not including) 1. It is passed
// in so tests can use a fixed one.
export function makeText(options: TextOptions, random: () => number = Math.random): string {
	const list = WORDS[options.language];
	const out: string[] = [];
	for (let i = 0; i < options.count; i++) {
		let word = list[Math.floor(random() * list.length)] ?? '';
		// About one word in seven becomes a number (1 to 3 digits)
		if (options.numbers && random() < 0.15) word = String(Math.floor(random() * 1000));
		// About one word in five gets a mark after it
		if (options.punctuation && random() < 0.2) {
			word += MARKS[Math.floor(random() * MARKS.length)] ?? '';
		}
		out.push(word);
	}
	return out.join(' ');
}

// ---- quotes ----
// A quote as the tool gets it from the typing texts: the exact line to type (such as
// "Quote" - Name) and where it comes from.
export type Quote = { id: string; topic: string; text: string; source: string };

// The lengths a member can pick, by the number of characters in the line to type
export const QUOTE_LENGTHS = [
	{ value: 1, label: 'short', max: 80 },
	{ value: 2, label: 'medium', max: 120 },
	{ value: 3, label: 'long', max: Infinity }
] as const;

// How many characters a timed test made of quotes starts with. It is more than anyone can type in
// two minutes.
export const TIMED_CHARS = 1500;

// Picks one quote of the length asked for (1 short, 2 medium, 3 long). If there is none of that
// length, any quote will do. Returns undefined only when the list is empty.
export function pickQuote(
	quotes: Quote[],
	length: number,
	random: () => number = Math.random
): Quote | undefined {
	const index = QUOTE_LENGTHS.findIndex((item) => item.value === length);
	const min = index > 0 ? QUOTE_LENGTHS[index - 1].max : 0;
	const max = QUOTE_LENGTHS[index]?.max ?? Infinity;
	const fitting = quotes.filter((quote) => quote.text.length > min && quote.text.length <= max);
	const list = fitting.length > 0 ? fitting : quotes;
	return list[Math.floor(random() * list.length)];
}

// Makes the text for a timed test from quotes: random quotes one after the other, with a space
// between, until there are at least `characters` letters. A quote is not used twice in a row.
export function quotesText(
	quotes: Quote[],
	characters: number = TIMED_CHARS,
	random: () => number = Math.random
): string {
	if (quotes.length === 0) return '';
	const out: string[] = [];
	let length = 0;
	let last = -1;
	while (length < characters) {
		let index = Math.floor(random() * quotes.length);
		if (quotes.length > 1 && index === last) index = (index + 1) % quotes.length;
		last = index;
		const text = quotes[index]?.text ?? '';
		out.push(text);
		length += text.length + 1;
	}
	return out.join(' ');
}

export type Score = {
	// Words per minute from the letters that are right (a word is five characters)
	wpm: number;
	// Words per minute from everything typed, right or wrong
	raw: number;
	// Per cent of key presses that were right
	accuracy: number;
	// Letters in the text that are right, wrong, and not reached
	correct: number;
	incorrect: number;
	missed: number;
};

const perMinute = (characters: number, ms: number): number =>
	ms > 0 ? Math.round(characters / 5 / (ms / 60000)) : 0;

// Works out the score. `target` is the text, `typed` what is in the box now, `hits` and `misses` the
// number of right and wrong key presses so far, and `ms` how long the test ran.
export function score(
	target: string,
	typed: string,
	hits: number,
	misses: number,
	ms: number
): Score {
	let correct = 0;
	for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++;
	const keys = hits + misses;
	return {
		wpm: perMinute(correct, ms),
		raw: perMinute(typed.length, ms),
		accuracy: keys > 0 ? Math.round((hits / keys) * 100) : 100,
		correct,
		incorrect: typed.length - correct,
		missed: Math.max(0, target.length - typed.length)
	};
}

// Counts the new key presses when the box grows from `before` to `after`: how many of the new
// letters are right and how many are wrong. Taking letters away (Backspace) adds nothing.
export function newKeys(
	target: string,
	before: string,
	after: string
): { hits: number; misses: number } {
	let hits = 0;
	let misses = 0;
	for (let i = before.length; i < after.length; i++) {
		if (after[i] === target[i]) hits++;
		else misses++;
	}
	return { hits, misses };
}

// One point on the results chart: what happened in one second of the test.
export type Sample = {
	// Which second this is (1 is the first second)
	second: number;
	// Speed over the whole test so far, from the letters that are right
	wpm: number;
	// Speed in this second only, from everything typed (right or wrong)
	raw: number;
	// Wrong key presses in this second
	errors: number;
};

// Makes one sample. `span` is how many seconds it covers (1, or less for the last part second),
// `correctNow` and `typedNow` are the totals so far, and `typedBefore` was the total at the last
// sample.
export function buildSample(
	second: number,
	span: number,
	elapsedMs: number,
	correctNow: number,
	typedNow: number,
	typedBefore: number,
	errors: number
): Sample {
	return {
		second,
		wpm: perMinute(correctNow, elapsedMs),
		raw: perMinute(Math.max(0, typedNow - typedBefore), span * 1000),
		errors
	};
}

// How steady the speed was, as a number from 0 to 100 (100 is perfectly steady). It is 100 minus the
// ups and downs in the per-second speed, as a per cent of the average. It needs at least two
// seconds to mean anything, so it returns null before that.
export function consistency(samples: Sample[]): number | null {
	if (samples.length < 2) return null;
	const speeds = samples.map((sample) => sample.raw);
	const mean = speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length;
	if (mean === 0) return 0;
	const variance = speeds.reduce((sum, speed) => sum + (speed - mean) ** 2, 0) / speeds.length;
	return Math.max(0, Math.min(100, Math.round(100 - (Math.sqrt(variance) / mean) * 100)));
}
