// Typing practice: the lessons, and the rules for working out how well someone typed. The browser
// (the practice page) and the server (when a session is saved) both use this, so it holds no
// secrets and never talks to the database or the browser's storage.
//
// How a session works, in plain words:
// - A lesson is a few short lines. The ninja types one character at a time.
// - A wrong key is counted as a miss and the cursor waits until the right key is pressed. This keeps
//   the practice calm and makes the per-key numbers clean.
// - We only keep numbers about keys (hits, misses, time), never what was typed, so a saved session
//   is small and holds nothing personal.
//
// The lessons are in src/content/typing.json. The build stops if that file is wrong (see
// scripts/check-content.mjs).
import data from '../content/typing.json';

export type TypingTrack = { id: string; label: string; description: string; code: boolean };
export type TypingLesson = {
	id: string;
	title: string;
	track: string;
	level: number;
	lines: string[];
};

export const TRACKS: TypingTrack[] = data.tracks;
export const LESSONS: TypingLesson[] = data.lessons;

// The lesson with this ID, or undefined if it is not on the list
export function findLesson(id: string): TypingLesson | undefined {
	return LESSONS.find((lesson) => lesson.id === id);
}

// The track with this ID, or undefined
export function findTrack(id: string): TypingTrack | undefined {
	return TRACKS.find((track) => track.id === id);
}

// How many characters there are to type in a lesson
export function lessonLength(lesson: TypingLesson): number {
	return lesson.lines.reduce((total, line) => total + line.length, 0);
}

// ---------------------------------------------------------------------------------------------
// Limits. They keep saved data small and sensible, and the server checks every one again.
// ---------------------------------------------------------------------------------------------

// A pause longer than this does not count as typing time (someone looked away, or got a drink)
export const MAX_GAP_MS = 5000;
// A session shorter or longer than this can't be saved
export const MIN_SESSION_MS = 2000;
export const MAX_SESSION_MS = 30 * 60 * 1000;
// A speed above this is almost certainly a mistake, so it can't be saved
export const MAX_WPM = 300;
// The most different keys and mix-ups kept in one session
export const MAX_KEYS = 120;
export const MAX_PAIRS = 200;
// The most kinds of mix-up kept in a member's totals
export const MAX_SUMMARY_PAIRS = 1000;
// The most sessions one member can keep. Delete some (or export them first) to save more.
export const MAX_SESSIONS = 500;

// ---------------------------------------------------------------------------------------------
// One run through a lesson
// ---------------------------------------------------------------------------------------------

// What we know about one key: [hits (right presses), misses (wrong presses while it was wanted),
// total milliseconds it took to hit it]. The key is the character that was wanted, such as "a".
export type KeyStat = [hits: number, misses: number, ms: number];

// A run through a lesson, kept as plain data so it can be saved in the browser and sent to the
// server. The page changes it in place with `press`.
export type Run = {
	lesson: string;
	// Which line and which character we are on
	line: number;
	pos: number;
	// When the last key was pressed (milliseconds), or null before the first key
	lastAt: number | null;
	// Typing time so far, leaving out long pauses
	ms: number;
	hits: number;
	misses: number;
	keys: Record<string, KeyStat>;
	// Mix-ups: two characters, the one that was wanted and then the one that was pressed
	pairs: Record<string, number>;
	done: boolean;
};

// A fresh run at the start of a lesson
export function newRun(lesson: TypingLesson): Run {
	return {
		lesson: lesson.id,
		line: 0,
		pos: 0,
		lastAt: null,
		ms: 0,
		hits: 0,
		misses: 0,
		keys: {},
		pairs: {},
		done: false
	};
}

// The character the ninja has to type next, or undefined when the lesson is finished
export function wanted(run: Run, lesson: TypingLesson): string | undefined {
	return lesson.lines[run.line]?.[run.pos];
}

// Handles one key press. Changes the run in place, and says what happened:
// 'hit' (right key), 'miss' (wrong key) or 'ignored' (nothing to type any more).
// `now` is the time in milliseconds, so the same code can be tested with made-up times.
export function press(
	run: Run,
	lesson: TypingLesson,
	typed: string,
	now: number
): 'hit' | 'miss' | 'ignored' {
	const expected = wanted(run, lesson);
	if (run.done || expected === undefined) return 'ignored';

	// Time since the previous key. The first key starts the clock, so it adds nothing.
	// (Rounded to whole milliseconds, because the browser's clock has fractions and every saved time
	// is a whole number.)
	const gap =
		run.lastAt === null ? 0 : Math.round(Math.min(Math.max(now - run.lastAt, 0), MAX_GAP_MS));
	run.lastAt = now;
	run.ms += gap;

	const stat = (run.keys[expected] ??= [0, 0, 0]);
	if (typed === expected) {
		stat[0] += 1;
		stat[2] += gap;
		run.hits += 1;
		// Move on, to the next line if this one is finished
		run.pos += 1;
		if (run.pos >= (lesson.lines[run.line]?.length ?? 0)) {
			run.line += 1;
			run.pos = 0;
			if (run.line >= lesson.lines.length) run.done = true;
		}
		return 'hit';
	}

	stat[1] += 1;
	run.misses += 1;
	const pair = expected + typed;
	// Keep the list of mix-ups small: a new kind of mix-up is dropped once the list is full
	if (pair in run.pairs || Object.keys(run.pairs).length < MAX_PAIRS) {
		run.pairs[pair] = (run.pairs[pair] ?? 0) + 1;
	}
	return 'miss';
}

// The headline numbers for a run (or a saved session)
export type Result = {
	// Characters typed correctly, and wrong presses
	chars: number;
	errors: number;
	// Typing time in milliseconds
	ms: number;
	// Words per minute (a "word" is 5 characters, the usual way to count) and percent right
	wpm: number;
	accuracy: number;
};

// Works out the headline numbers from hits, misses and time
export function resultFrom(hits: number, misses: number, ms: number): Result {
	const presses = hits + misses;
	const minutes = ms / 60000;
	return {
		chars: hits,
		errors: misses,
		ms,
		wpm: minutes > 0 ? Math.round((hits / 5 / minutes) * 10) / 10 : 0,
		accuracy: presses > 0 ? Math.round((hits / presses) * 1000) / 10 : 100
	};
}

// The headline numbers for a run
export function resultOf(run: Run): Result {
	return resultFrom(run.hits, run.misses, run.ms);
}

// A character in words, for messages and screen readers: "space" instead of an empty-looking gap
export function describeChar(char: string): string {
	if (char === '\n') return 'enter';
	return char === ' ' ? 'space' : char;
}

// ---------------------------------------------------------------------------------------------
// Checking a session that arrives from the browser (the server uses this before saving)
// ---------------------------------------------------------------------------------------------

// A session that has passed every check
export type CleanSession = {
	lesson: string;
	track: string;
	level: number;
	ms: number;
	hits: number;
	misses: number;
	// Typing tests only: the letters that were right at the end (speed is worked out from these, so
	// deleting and retyping a letter can't make a ninja look faster)
	correct?: number;
	keys: Record<string, KeyStat>;
	pairs: Record<string, number>;
	// Typing tests only: extra facts kept with the session
	extra?: { consistency: number | null; punctuation: boolean; numbers: boolean };
};

// The headline numbers for a saved session. A typing test counts speed from the letters that were
// right at the end; a lesson counts it from the right key presses.
export function sessionResult(session: CleanSession): Result {
	const base = resultFrom(session.hits, session.misses, session.ms);
	if (session.correct === undefined) return base;
	return { ...base, wpm: resultFrom(session.correct, 0, session.ms).wpm };
}

// ---------------------------------------------------------------------------------------------
// Typing tests (the time and words tests). A saved test is named like "time-15-ga": the kind, the
// amount and the language. This name goes where a lesson's name goes in the saved session.
// ---------------------------------------------------------------------------------------------

// The kinds of test that can be saved, and their amounts: seconds (time, and timeq for a timed test
// of quotes), words (an older kind that is no longer offered), or the length of a quote (1 short,
// 2 medium, 3 long). A poem and a piece of code have no amount: they are named by the poem or the
// category.
export const TEST_AMOUNTS = {
	time: [15, 30, 60, 120],
	words: [10, 25, 50, 100],
	timeq: [15, 30, 60, 120],
	quote: [1, 2, 3]
} as const;
export const QUOTE_LENGTH_NAMES = ['short', 'medium', 'long'] as const;
// The kinds of code that can be typed (the front matter `code` of a typing text)
export const CODE_CATEGORIES = ['html', 'css', 'javascript', 'python', 'yaml'] as const;
export const TEST_LANGUAGES = ['en', 'ga', 'fr', 'uk'] as const;
export const LANGUAGE_NAMES: Record<string, string> = {
	en: 'English',
	ga: 'Gaeilge',
	fr: 'Français',
	uk: 'Українська'
};
// A test lasts at most this long to be saved
export const MAX_TEST_MS = 10 * 60 * 1000;

export type TestKind = {
	mode: 'time' | 'words' | 'timeq' | 'quote' | 'poem' | 'code';
	amount: number;
	language: (typeof TEST_LANGUAGES)[number];
	// A poem: its file name without .md (such as en-poem-yeats-lake-isle-of-innisfree is the whole
	// name). Code: the category. Nothing for the other kinds.
	name?: string;
};

// The saved name of a test: time-15-ga, quote-1-en, timeq-30-fr, code-html, or for a poem the
// name of its file, such as en-poem-yeats-lake-isle-of-innisfree. A poem or a piece of code gets
// a best of its own, a quote a best for its length.
export function testId(test: TestKind): string {
	if (test.mode === 'poem') return test.name ?? '';
	if (test.mode === 'code') return `code-${test.name}`;
	return `${test.mode}-${test.amount}-${test.language}`;
}

// Reads a name like "time-15-ga". It gives nothing if it isn't one of the tests we have.
export function parseTestId(id: string): TestKind | undefined {
	const poem = /^([a-z]{2})-poem-([a-z0-9-]{1,100})$/.exec(id);
	if (poem) {
		const language = TEST_LANGUAGES.find((item) => item === poem[1]);
		return language ? { mode: 'poem', amount: 0, language, name: id } : undefined;
	}
	const code = /^code-([a-z]+)$/.exec(id);
	if (code) {
		const category = CODE_CATEGORIES.find((item) => item === code[1]);
		return category ? { mode: 'code', amount: 0, language: 'en', name: category } : undefined;
	}
	const [mode, amountText, language, ...rest] = id.split('-');
	if (
		rest.length > 0 ||
		(mode !== 'time' && mode !== 'words' && mode !== 'timeq' && mode !== 'quote')
	) {
		return undefined;
	}
	const amount = Number(amountText);
	const amounts: readonly number[] = TEST_AMOUNTS[mode];
	const known = TEST_LANGUAGES.find((item) => item === language);
	if (!amounts.includes(amount) || !known) return undefined;
	return { mode, amount, language: known };
}

// A name for people: "time 15 · Gaeilge". Anything that isn't a test is shown as it is.
export function testLabel(id: string): string {
	const test = parseTestId(id);
	if (!test) return id;
	const language = LANGUAGE_NAMES[test.language];
	if (test.mode === 'poem')
		return `poem · ${(test.name ?? '').replace(/^[a-z]{2}-poem-/, '').replaceAll('-', ' ')} · ${language}`;
	if (test.mode === 'code') return `code · ${test.name}`;
	if (test.mode === 'quote') return `quote ${QUOTE_LENGTH_NAMES[test.amount - 1]} · ${language}`;
	if (test.mode === 'timeq') return `time ${test.amount} · quotes · ${language}`;
	return `${test.mode} ${test.amount} · ${language}`;
}

// True if the value is a whole number from 0 up to the limit
function isCount(value: unknown, limit: number): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= limit;
}

// True if the value is a plain object such as { a: 1 }
function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Checks the per-key detail of a session sent by the browser: every key is one character with three
// counts that add up to the session's totals, and every mix-up is two characters and a count.
function cleanDetail(
	raw: Record<string, unknown>,
	hits: number,
	misses: number
): Pick<CleanSession, 'keys' | 'pairs'> | string {
	if (!isObject(raw.keys) || !isObject(raw.pairs)) return 'That session could not be read.';

	const keys: Record<string, KeyStat> = {};
	let keyHits = 0;
	let keyMisses = 0;
	const entries = Object.entries(raw.keys);
	if (entries.length > MAX_KEYS) return 'That session has too many different keys.';
	for (const [char, stat] of entries) {
		if (char.length !== 1 || !Array.isArray(stat) || stat.length !== 3) {
			return 'That session could not be read.';
		}
		const [h, m, t] = stat as unknown[];
		if (!isCount(h, 100000) || !isCount(m, 100000) || !isCount(t, MAX_SESSION_MS)) {
			return 'That session could not be read.';
		}
		keys[char] = [h, m, t];
		keyHits += h;
		keyMisses += m;
	}
	if (keyHits !== hits || keyMisses !== misses) return 'That session does not add up.';

	// Together the mix-ups can't be more than the misses
	const pairs: Record<string, number> = {};
	let pairTotal = 0;
	const pairEntries = Object.entries(raw.pairs);
	if (pairEntries.length > MAX_PAIRS) return 'That session has too many mix-ups.';
	for (const [pair, count] of pairEntries) {
		if (pair.length !== 2 || !isCount(count, 100000)) return 'That session could not be read.';
		pairs[pair] = count;
		pairTotal += count;
	}
	if (pairTotal > misses) return 'That session does not add up.';
	return { keys, pairs };
}

// Checks a typing test (time or words) sent by the browser. The browser can't prove the test was
// really typed, and doesn't need to: these are only the member's own stats. What is checked is that
// the numbers make sense together.
function cleanTest(raw: Record<string, unknown>, test: TestKind): CleanSession | string {
	if (!isCount(raw.hits, 100000) || !isCount(raw.misses, 100000) || !isCount(raw.correct, 100000)) {
		return 'That session could not be read.';
	}
	const { hits, misses, correct } = raw;
	// A letter that is right at the end was typed right at least once
	if (correct > hits) return 'That session does not add up.';
	if (!isCount(raw.ms, MAX_TEST_MS)) return 'That test took too long to save.';
	const ms = raw.ms;
	if (ms < MIN_SESSION_MS) return 'That session was too short to save.';
	// Only a finished test can be saved: a timed test ran its full time, a words test typed at
	// least a letter and a space for every word, and a quote, poem or piece of code was typed
	// through to the end (the shortest are about 40 letters, so a few mistakes are allowed for)
	if ((test.mode === 'time' || test.mode === 'timeq') && ms !== test.amount * 1000)
		return 'Only a finished test can be saved.';
	if (test.mode === 'words' && hits < test.amount * 2 - 1)
		return 'Only a finished test can be saved.';
	if (test.mode === 'quote' && hits < 20) return 'Only a finished test can be saved.';
	if ((test.mode === 'poem' || test.mode === 'code') && hits < 30) {
		return 'Only a finished test can be saved.';
	}
	if (resultFrom(correct, 0, ms).wpm > MAX_WPM) return 'That speed does not look right.';

	const detail = cleanDetail(raw, hits, misses);
	if (typeof detail === 'string') return detail;

	const consistency = raw.consistency === null ? null : raw.consistency;
	if (consistency !== null && !isCount(consistency, 100)) return 'That session could not be read.';
	if (typeof raw.punctuation !== 'boolean' || typeof raw.numbers !== 'boolean') {
		return 'That session could not be read.';
	}
	return {
		lesson: testId(test),
		track: 'test',
		level: 0,
		ms,
		hits,
		misses,
		correct,
		...detail,
		extra: { consistency, punctuation: raw.punctuation, numbers: raw.numbers }
	};
}

// Checks a session sent by the browser. It gives back the clean session, or a sentence saying what
// was wrong. Nothing is trusted: the lesson must exist and have been finished, and the numbers must
// add up. (The numbers can't prove who typed them, and don't need to: they are only the member's
// own stats.)
export function cleanSession(raw: unknown): CleanSession | string {
	if (!isObject(raw)) return 'That session could not be read.';
	// A typing test (time or words) has its own checks
	const test = typeof raw.lesson === 'string' ? parseTestId(raw.lesson) : undefined;
	if (test) return cleanTest(raw, test);
	const lesson = typeof raw.lesson === 'string' ? findLesson(raw.lesson) : undefined;
	if (!lesson) return 'That lesson does not exist.';

	const length = lessonLength(lesson);
	// Only a finished lesson can be saved, so the hits are exactly the lesson's characters
	if (raw.hits !== length) return 'Only a finished lesson can be saved.';
	if (!isCount(raw.misses, 10000)) return 'That session could not be read.';
	const hits = length;
	const misses = raw.misses;
	if (!isCount(raw.ms, MAX_SESSION_MS)) return 'That session took too long to save.';
	const ms = raw.ms;
	if (ms < MIN_SESSION_MS) return 'That session was too short to save.';
	if (resultFrom(hits, misses, ms).wpm > MAX_WPM) return 'That speed does not look right.';

	const detail = cleanDetail(raw, hits, misses);
	if (typeof detail === 'string') return detail;
	const { keys, pairs } = detail;

	return {
		lesson: lesson.id,
		track: lesson.track,
		level: lesson.level,
		ms,
		hits,
		misses,
		keys,
		pairs
	};
}

// ---------------------------------------------------------------------------------------------
// Totals across all of a member's saved sessions
// ---------------------------------------------------------------------------------------------

// What one lesson looks like across sessions
export type LessonBest = { n: number; bestWpm: number; bestAccuracy: number };

// A member's totals. It is kept in one small row, so showing the stats page needs one read, not one
// for every session. Anything in it can be worked out again from the sessions.
export type Summary = {
	sessions: number;
	chars: number;
	errors: number;
	ms: number;
	bestWpm: number;
	bestAccuracy: number;
	// Days in a row with a saved session, and the last such day ('2026-12-18', Irish time)
	streak: number;
	lastDay: string | null;
	keys: Record<string, KeyStat>;
	pairs: Record<string, number>;
	lessons: Record<string, LessonBest>;
};

// A summary with nothing in it yet
export function emptySummary(): Summary {
	return {
		sessions: 0,
		chars: 0,
		errors: 0,
		ms: 0,
		bestWpm: 0,
		bestAccuracy: 0,
		streak: 0,
		lastDay: null,
		keys: {},
		pairs: {},
		lessons: {}
	};
}

// The date in Ireland as '2026-12-18'. "en-CA" is the locale that writes dates this way.
export function dublinDay(date: Date): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(date);
}

// How many days from one '2026-12-18' to another
function daysBetween(from: string, to: string): number {
	return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

// Adds one session to the totals, changing them in place. `day` is the day it was saved.
export function addToSummary(summary: Summary, session: CleanSession, day: string): void {
	const result = sessionResult(session);
	summary.sessions += 1;
	summary.chars += session.hits;
	summary.errors += session.misses;
	summary.ms += session.ms;
	summary.bestWpm = Math.max(summary.bestWpm, result.wpm);
	summary.bestAccuracy = Math.max(summary.bestAccuracy, result.accuracy);

	// A streak goes up when this is the next day, stays the same on the same day, and starts again
	// after a gap
	if (summary.lastDay === null) summary.streak = 1;
	else {
		const gap = daysBetween(summary.lastDay, day);
		if (gap === 1) summary.streak += 1;
		else if (gap > 1 || gap < 0) summary.streak = 1;
	}
	summary.lastDay = day;

	for (const [char, [hits, misses, ms]] of Object.entries(session.keys)) {
		const total = (summary.keys[char] ??= [0, 0, 0]);
		total[0] += hits;
		total[1] += misses;
		total[2] += ms;
	}
	for (const [pair, count] of Object.entries(session.pairs)) {
		if (pair in summary.pairs || Object.keys(summary.pairs).length < MAX_SUMMARY_PAIRS) {
			summary.pairs[pair] = (summary.pairs[pair] ?? 0) + count;
		}
	}

	const lesson = (summary.lessons[session.lesson] ??= { n: 0, bestWpm: 0, bestAccuracy: 0 });
	lesson.n += 1;
	lesson.bestWpm = Math.max(lesson.bestWpm, result.wpm);
	lesson.bestAccuracy = Math.max(lesson.bestAccuracy, result.accuracy);
}

// Which "auto" triggers (see src/content/achievements.json) a session has just earned. `before` is
// the totals as they were before this session, and `after` as they are now.
export function triggersFor(before: Summary, session: CleanSession, after: Summary): string[] {
	const result = sessionResult(session);
	const triggers: string[] = [];
	if (before.sessions === 0) triggers.push('typing-first');
	if (result.accuracy >= 95) triggers.push('typing-accurate');
	// Beating your own best speed on the same lesson, without getting careless
	const earlier = before.lessons[session.lesson];
	if (earlier && result.wpm > earlier.bestWpm && result.accuracy >= 90) {
		triggers.push('typing-improved');
	}
	if (after.streak >= 3) triggers.push('typing-streak');
	if (findTrack(session.track)?.code || session.lesson.startsWith('code-')) {
		triggers.push('typing-code');
	}
	return triggers;
}

// Reads the per-key detail of a saved session from the database, leaving out anything that doesn't
// look right. Unlike `cleanSession` it does not need the lesson to still be on the list, so
// working the totals out again never loses old sessions when the lessons are edited.
export function readDetail(raw: unknown): Pick<CleanSession, 'keys' | 'pairs' | 'correct'> {
	const keys: Record<string, KeyStat> = {};
	const pairs: Record<string, number> = {};
	if (isObject(raw) && isObject(raw.keys)) {
		for (const [char, stat] of Object.entries(raw.keys)) {
			if (char.length === 1 && Array.isArray(stat) && stat.length === 3) {
				const [h, m, t] = stat as unknown[];
				if (isCount(h, 1e9) && isCount(m, 1e9) && isCount(t, 1e12)) keys[char] = [h, m, t];
			}
		}
	}
	if (isObject(raw) && isObject(raw.pairs)) {
		for (const [pair, count] of Object.entries(raw.pairs)) {
			if (pair.length === 2 && isCount(count, 1e9)) pairs[pair] = count;
		}
	}
	// A typing test also kept the letters that were right at the end
	const correct = isObject(raw) && isCount(raw.correct, 1e9) ? raw.correct : undefined;
	return correct === undefined ? { keys, pairs } : { keys, pairs, correct };
}

// Reads a saved summary from the database. Anything that doesn't look right gives an empty one,
// so a bad row can never break the page.
export function parseSummary(raw: unknown): Summary {
	const empty = emptySummary();
	if (!isObject(raw)) return empty;
	const numbers = [
		'sessions',
		'chars',
		'errors',
		'ms',
		'bestWpm',
		'bestAccuracy',
		'streak'
	] as const;
	for (const name of numbers) {
		const value = raw[name];
		if (typeof value === 'number' && Number.isFinite(value) && value >= 0) empty[name] = value;
	}
	if (typeof raw.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay)) {
		empty.lastDay = raw.lastDay;
	}
	if (isObject(raw.keys)) {
		for (const [char, stat] of Object.entries(raw.keys)) {
			if (char.length === 1 && Array.isArray(stat) && stat.length === 3) {
				const [h, m, t] = stat as unknown[];
				if (isCount(h, 1e9) && isCount(m, 1e9) && isCount(t, 1e12)) empty.keys[char] = [h, m, t];
			}
		}
	}
	if (isObject(raw.pairs)) {
		for (const [pair, count] of Object.entries(raw.pairs)) {
			if (pair.length === 2 && isCount(count, 1e9)) empty.pairs[pair] = count;
		}
	}
	if (isObject(raw.lessons)) {
		for (const [id, best] of Object.entries(raw.lessons)) {
			if (!isObject(best) || !(findLesson(id) || parseTestId(id))) continue;
			const { n, bestWpm, bestAccuracy } = best;
			if (isCount(n, 1e9) && typeof bestWpm === 'number' && typeof bestAccuracy === 'number') {
				empty.lessons[id] = { n, bestWpm, bestAccuracy };
			}
		}
	}
	return empty;
}

// ---------------------------------------------------------------------------------------------
// Display settings (kept only in the browser, see typing-storage.ts)
// ---------------------------------------------------------------------------------------------

export type TypingSettings = {
	// How big the text to type is
	size: 'normal' | 'large' | 'xlarge';
	// Space between letters and lines
	spacing: 'normal' | 'wide';
	// The site's usual font, or a font where every letter is the same width (good for code)
	font: 'site' | 'mono';
	// A thicker border and stronger colours
	contrast: 'normal' | 'high';
	// Show the speed while typing. Off by default so there is no pressure.
	live: boolean;
	// Have a screen reader say each miss. Off by default so it stays quiet.
	speakMisses: boolean;
};

export const DEFAULT_SETTINGS: TypingSettings = {
	size: 'large',
	spacing: 'normal',
	font: 'site',
	contrast: 'normal',
	live: false,
	speakMisses: false
};

// Takes whatever was saved in the browser and gives back valid settings. Anything that is not one
// of the known choices becomes the default.
export function cleanSettings(raw: unknown): TypingSettings {
	const settings = { ...DEFAULT_SETTINGS };
	if (!isObject(raw)) return settings;
	if (raw.size === 'normal' || raw.size === 'large' || raw.size === 'xlarge')
		settings.size = raw.size;
	if (raw.spacing === 'normal' || raw.spacing === 'wide') settings.spacing = raw.spacing;
	if (raw.font === 'site' || raw.font === 'mono') settings.font = raw.font;
	if (raw.contrast === 'normal' || raw.contrast === 'high') settings.contrast = raw.contrast;
	if (typeof raw.live === 'boolean') settings.live = raw.live;
	if (typeof raw.speakMisses === 'boolean') settings.speakMisses = raw.speakMisses;
	return settings;
}

// Checks a run saved in the browser before carrying on from it (the page may have been left open,
// or the lesson list may have changed). Gives back the run, or undefined if it can't be used.
export function cleanRun(raw: unknown): Run | undefined {
	if (!isObject(raw) || typeof raw.lesson !== 'string') return undefined;
	const lesson = findLesson(raw.lesson);
	if (!lesson) return undefined;
	if (!isCount(raw.line, lesson.lines.length) || !isCount(raw.pos, 1000)) return undefined;
	if (!isCount(raw.ms, MAX_SESSION_MS) || !isCount(raw.hits, 100000)) return undefined;
	if (!isCount(raw.misses, 100000) || !isObject(raw.keys) || !isObject(raw.pairs)) return undefined;
	if (raw.line >= lesson.lines.length || raw.pos >= (lesson.lines[raw.line]?.length ?? 0)) {
		return undefined;
	}
	return {
		lesson: lesson.id,
		line: raw.line,
		pos: raw.pos,
		// A pause while the page was closed must not count, so the clock restarts at the next key
		lastAt: null,
		ms: raw.ms,
		hits: raw.hits,
		misses: raw.misses,
		keys: raw.keys as Record<string, KeyStat>,
		pairs: raw.pairs as Record<string, number>,
		done: false
	};
}
