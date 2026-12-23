// Checks the content files for mistakes that the site build can't see. Runs before every build
// (pnpm runs it as "prebuild"), and by hand with: pnpm run check:content
//
// - A published page can't still have placeholders such as TODO or TO BE COMPLETED
// - A published page's pictures need a description (alt text)
// - A page's image and imageAlt go together, and the picture file must exist
// - The achievements file (src/content/achievements.json) is valid: known icons and categories,
//   no repeated IDs
// - The terminal challenges file (src/content/challenges.json) is valid: known checks, absolute
//   paths, no repeated IDs, `requires` pointing at an earlier challenge
// - The typing word lists (src/content/typing-words.json) are valid: four languages, plain words.
// - The project name words (src/content/project-words.json) are valid: four lists of plain lowercase
//   words, none used twice.
// - The typing lessons file (src/content/typing.json) is valid: known tracks, plain keyboard
//   characters, short lines, no repeated IDs
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ICONS } from '../src/lib/achievement-icons.js';
import { RARITIES } from '../src/lib/rarity.ts';
import { FONT_ADDRESS } from '../src/lib/fonts.ts';
import { cleanTags, IMAGE_TYPES } from '../src/lib/image-rules.js';
import { CODE_LANGUAGES, TEXT_KINDS, TEXT_LANGUAGES } from '../src/lib/content-schema.ts';
import { contentFiles, getValue, readPage } from './content-files.mjs';

const PLACEHOLDER = /\bTODO\b|\bXXX\b|\[PLACEHOLDER\]|TO BE COMPLETED/;
// ![alt](address), including an empty alt
const PICTURE = /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g;

// Problems are collected and shown together at the end, so you can fix them in one go
const problems = [];
const problem = (file, message) => problems.push(`${file}: ${message}`);

// A typing text (src/content/typing-texts): a poem, quote or piece of code that the typing tool types
// out. The file is named <language>-<kind>-<name>.md, and its front matter says where the text comes
// from and who allowed it. The text has to be typeable on a keyboard, so the curly quotes and long
// dashes that word processors make are not allowed.
function checkTypingText(file, page) {
	const language = getValue(page.lines, 'language');
	const kind = getValue(page.lines, 'kind');
	if (!TEXT_LANGUAGES.includes(language)) {
		problem(file, `language must be one of: ${TEXT_LANGUAGES.join(', ')}`);
	}
	if (!TEXT_KINDS.includes(kind)) problem(file, `kind must be one of: ${TEXT_KINDS.join(', ')}`);
	if (!basename(file).startsWith(`${language}-${kind}-`)) {
		problem(file, `the file name must start with ${language}-${kind}-`);
	}
	if (!getValue(page.lines, 'permission')) problem(file, 'needs permission');
	if (kind === 'quote') {
		// A file of quotes holds one block for each quote, with a blank line between blocks. The first
		// line is exactly what is typed, "Quote" - Name. Then a Source: line, and a Permission: line
		// only when it differs from the file's own permission.
		if (!getValue(page.lines, 'topic')) problem(file, 'a file of quotes needs a topic');
		for (const block of page.rest.trim().split(/\n\s*\n/)) {
			const [line, ...notes] = block.split('\n');
			if (!/^".+" - \S.*$/.test(line))
				problem(file, `the quote must look like "Quote" - Name: ${line}`);
			if (!notes.some((note) => /^Source: \S/.test(note)))
				problem(file, `needs a Source: line: ${line}`);
			for (const note of notes) {
				if (!/^(Source|Permission): \S/.test(note))
					problem(file, `unknown line in a quote: ${note}`);
			}
		}
	} else {
		if (!getValue(page.lines, 'citation')) problem(file, 'needs citation');
		if (kind === 'poem' && !getValue(page.lines, 'author')) problem(file, 'needs author');
	}
	if (kind === 'code') {
		if (!CODE_LANGUAGES.includes(getValue(page.lines, 'code'))) {
			problem(file, `a code text needs code: ${CODE_LANGUAGES.join(', ')}`);
		}
		if (getValue(page.lines, 'approver') !== 'mentor')
			problem(file, 'code is approved by a mentor');
		// A file of code holds snippets: a ## title, then the code in a fenced block. Spaces, not tabs.
		const titles = (page.rest.match(/^## .+$/gm) ?? []).length;
		const snippets = [...page.rest.matchAll(/^## .+\n+```[a-z]*\n[\s\S]*?\n```/gm)].length;
		if (snippets === 0 || snippets !== titles) {
			problem(file, 'each ## title needs a fenced code block under it');
		}
		if (page.rest.includes('\t')) problem(file, 'code must use spaces, not tabs');
	}
	if (page.rest.trim() === '') problem(file, 'has no text');
	const odd = /[\u2018\u2019\u201c\u201d\u2013\u2014\u2026\u00a0]/.exec(page.rest);
	if (odd)
		problem(file, `the text has a character that is not on a keyboard: ${odd[0]} (use ' " - ...)`);
}

// Check every content page in turn
for (const file of contentFiles()) {
	const page = readPage(file);
	if (page.missing) {
		problem(file, 'has no front matter');
		continue;
	}

	const published = getValue(page.lines, 'published') === 'true';
	const image = getValue(page.lines, 'image');
	const imageAlt = getValue(page.lines, 'imageAlt');

	if (getValue(page.lines, 'status') === 'draft') {
		problem(file, 'status draft is gone. Use "published: false" and "status: needs-review"');
	}

	if (image && !imageAlt) problem(file, 'image needs imageAlt');
	if (image && !/^https?:\/\//.test(image) && !existsSync(join(dirname(file), image))) {
		problem(file, `image "${image}" is not in the page's folder`);
	}

	if (file.startsWith('src/content/typing-texts/')) checkTypingText(file, page);

	// Code, in blocks or inline, is allowed to mention the words, so remove it before looking
	// for placeholders. The first expression removes ``` blocks, the second removes `inline code`.
	const text = page.rest.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

	if (published) {
		const found = PLACEHOLDER.exec(text);
		if (found) problem(file, `is published but still has a placeholder: ${found[0]}`);

		for (const [, alt, address] of text.matchAll(PICTURE)) {
			if (alt.trim() === '') problem(file, `picture ${address} has no description (alt text)`);
		}
	}
}

// The Leaving Certificate Computer Science outcomes (src/content/lc-cs-2027.json). The numbers are the
// specification's, so each strand must have exactly the outcomes the specification has, numbered in
// order from 1 (this catches a missing or doubled line when the file is typed out).
const OUTCOMES_FILE = 'src/content/lc-cs-2027.json';
const OUTCOMES_PER_STRAND = { 1: 22, 2: 21, 3: 9 };
const outcomeRefs = new Set();
try {
	const spec = JSON.parse(readFileSync(OUTCOMES_FILE, 'utf8'));
	if (!/^[a-z0-9-]+$/.test(spec.id ?? ''))
		problem(OUTCOMES_FILE, 'the id needs lowercase letters, numbers and dashes');
	for (const key of ['title', 'published', 'author', 'source'])
		if (typeof spec[key] !== 'string' || spec[key] === '')
			problem(OUTCOMES_FILE, `"${key}" is missing`);
	const topicIds = new Set();
	for (const strand of spec.strands ?? []) {
		let count = 0;
		if (typeof strand.blurb !== 'string' || strand.blurb === '' || strand.blurb.length > 160)
			problem(OUTCOMES_FILE, `strand "${strand.id}" needs a blurb of 1 to 160 characters`);
		for (const topic of strand.topics ?? []) {
			const topicName = `topic "${topic.id}"`;
			if (!/^[a-z0-9-]+$/.test(topic.id ?? ''))
				problem(OUTCOMES_FILE, `${topicName}: the id needs lowercase letters, numbers and dashes`);
			if (topicIds.has(topic.id)) problem(OUTCOMES_FILE, `${topicName} is repeated`);
			topicIds.add(topic.id);
			if (typeof topic.title !== 'string' || topic.title === '')
				problem(OUTCOMES_FILE, `${topicName} needs a title`);
			if (typeof topic.blurb !== 'string' || topic.blurb === '' || topic.blurb.length > 120)
				problem(OUTCOMES_FILE, `${topicName} needs a blurb of 1 to 120 characters`);
			for (const outcome of topic.outcomes ?? []) {
				count++;
				if (outcome.id !== `${strand.id}.${count}`)
					problem(OUTCOMES_FILE, `outcome "${outcome.id}" should be "${strand.id}.${count}"`);
				if (typeof outcome.text !== 'string' || outcome.text === '' || outcome.text.length > 100)
					problem(OUTCOMES_FILE, `outcome "${outcome.id}" needs text of 1 to 100 characters`);
				outcomeRefs.add(`${spec.id}:${outcome.id}`);
			}
		}
		if (count !== OUTCOMES_PER_STRAND[strand.id])
			problem(
				OUTCOMES_FILE,
				`strand ${strand.id} has ${count} outcomes, the specification has ${OUTCOMES_PER_STRAND[strand.id]}`
			);
	}
	if ((spec.strands ?? []).length !== Object.keys(OUTCOMES_PER_STRAND).length)
		problem(OUTCOMES_FILE, 'there should be three strands');
} catch (err) {
	problem(
		OUTCOMES_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The achievements file. It is data, not a page, so it is checked here on its own.
const ACHIEVEMENTS_FILE = 'src/content/achievements.json';
try {
	const { categories, achievements } = JSON.parse(readFileSync(ACHIEVEMENTS_FILE, 'utf8'));
	const library = JSON.parse(readFileSync('src/content/images.json', 'utf8')).images;
	const categoryIds = new Set();
	for (const category of categories) {
		if (!category.id || !category.label)
			problem(ACHIEVEMENTS_FILE, 'a category needs an id and a label');
		if (categoryIds.has(category.id))
			problem(ACHIEVEMENTS_FILE, `category "${category.id}" is repeated`);
		categoryIds.add(category.id);
	}
	const ids = new Set();
	for (const a of achievements) {
		const name = `achievement "${a.id}"`;
		if (!/^[a-z0-9-]+$/.test(a.id ?? ''))
			problem(ACHIEVEMENTS_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
		if (ids.has(a.id)) problem(ACHIEVEMENTS_FILE, `${name} is repeated`);
		ids.add(a.id);
		if (!a.title || a.title.length > 40)
			problem(ACHIEVEMENTS_FILE, `${name}: the title needs 1 to 40 characters`);
		if (!a.description || a.description.length > 120)
			problem(ACHIEVEMENTS_FILE, `${name}: the description needs 1 to 120 characters`);
		if (!categoryIds.has(a.category))
			problem(ACHIEVEMENTS_FILE, `${name}: category "${a.category}" is not in the list`);
		if (!(a.icon in ICONS))
			problem(
				ACHIEVEMENTS_FILE,
				`${name}: icon "${a.icon}" is not one of: ${Object.keys(ICONS).join(', ')}`
			);
		if (a.rarity !== undefined && !RARITIES.some((rarity) => rarity.id === a.rarity))
			problem(
				ACHIEVEMENTS_FILE,
				`${name}: rarity "${a.rarity}" is not one of: ${RARITIES.map((rarity) => rarity.id).join(', ')}`
			);
		if (a.art !== undefined) {
			const { library: libraryId, file, alt } = a.art;
			if ((libraryId === undefined) === (file === undefined)) {
				problem(ACHIEVEMENTS_FILE, `${name}: art needs either "library" or "file", not both`);
			} else if (libraryId !== undefined) {
				const image = library.find((item) => item.id === libraryId);
				if (!image)
					problem(
						ACHIEVEMENTS_FILE,
						`${name}: art "${libraryId}" is not a built-in library picture`
					);
				else if (image.category === 'people')
					problem(ACHIEVEMENTS_FILE, `${name}: art must not be a picture of people`);
			} else {
				if (!/^[a-z0-9][a-z0-9._-]*\.(webp|png|svg|gif)$/.test(file))
					problem(
						ACHIEVEMENTS_FILE,
						`${name}: art file "${file}" is not a plain picture file name`
					);
				if (typeof alt !== 'string' || alt.length === 0 || alt.length > 125 || alt.includes('"'))
					problem(
						ACHIEVEMENTS_FILE,
						`${name}: art with a file needs alt text (1 to 125 characters, no quotes)`
					);
			}
		}
		if (a.secret !== undefined && typeof a.secret !== 'boolean')
			problem(ACHIEVEMENTS_FILE, `${name}: secret must be true or false`);
		if (a.auto !== undefined && !/^[a-z][a-z0-9-]*$/.test(a.auto))
			problem(ACHIEVEMENTS_FILE, `${name}: auto needs lowercase letters, numbers and dashes`);
		if (a.outcomes !== undefined) {
			if (!Array.isArray(a.outcomes) || a.outcomes.length === 0)
				problem(ACHIEVEMENTS_FILE, `${name}: outcomes needs a list of at least one outcome`);
			else
				for (const ref of a.outcomes) {
					if (!outcomeRefs.has(ref))
						problem(ACHIEVEMENTS_FILE, `${name}: outcome "${ref}" is not in ${OUTCOMES_FILE}`);
					if (a.outcomes.indexOf(ref) !== a.outcomes.lastIndexOf(ref))
						problem(ACHIEVEMENTS_FILE, `${name}: outcome "${ref}" is listed twice`);
				}
		}
	}
} catch (err) {
	problem(
		ACHIEVEMENTS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The terminal challenges (src/content/challenges.json). Each check is one of a few kinds, which
// src/lib/terminal-simulator/challenges.ts knows how to test.
const CHALLENGES_FILE = 'src/content/challenges.json';
const CHECK_FIELDS = {
	ran: ['command'],
	cwd: ['path'],
	dir: ['path'],
	file: ['path'],
	missing: ['path']
};
try {
	const { sets } = JSON.parse(readFileSync(CHALLENGES_FILE, 'utf8'));
	const setIds = new Set();
	for (const set of sets) {
		const setName = `set "${set.id}"`;
		if (!/^[a-z0-9-]+$/.test(set.id ?? ''))
			problem(CHALLENGES_FILE, `${setName}: the id needs lowercase letters, numbers and dashes`);
		if (setIds.has(set.id)) problem(CHALLENGES_FILE, `${setName} is repeated`);
		setIds.add(set.id);
		if (!set.title || set.title.length > 40)
			problem(CHALLENGES_FILE, `${setName}: the title needs 1 to 40 characters`);
		if (!set.intro || set.intro.length > 200)
			problem(CHALLENGES_FILE, `${setName}: the intro needs 1 to 200 characters`);
		if (!Array.isArray(set.challenges) || set.challenges.length === 0)
			problem(CHALLENGES_FILE, `${setName}: needs at least one challenge`);
		const earlier = new Set();
		for (const c of set.challenges ?? []) {
			const name = `${setName}, challenge "${c.id}"`;
			if (!/^[a-z0-9-]+$/.test(c.id ?? ''))
				problem(CHALLENGES_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
			if (earlier.has(c.id)) problem(CHALLENGES_FILE, `${name} is repeated`);
			if (!c.title || c.title.length > 100)
				problem(CHALLENGES_FILE, `${name}: the title needs 1 to 100 characters`);
			if (!c.hint || c.hint.length > 250)
				problem(CHALLENGES_FILE, `${name}: the hint needs 1 to 250 characters`);
			if (c.requires !== undefined && !earlier.has(c.requires))
				problem(
					CHALLENGES_FILE,
					`${name}: requires "${c.requires}", which must come earlier in the set`
				);
			const fields = CHECK_FIELDS[c.check?.type];
			if (!fields) {
				problem(
					CHALLENGES_FILE,
					`${name}: the check type needs to be one of: ${Object.keys(CHECK_FIELDS).join(', ')}`
				);
			} else {
				for (const field of fields) {
					if (typeof c.check[field] !== 'string' || c.check[field] === '')
						problem(CHALLENGES_FILE, `${name}: the check needs "${field}"`);
				}
				if (c.check.type !== 'ran' && !c.check.path?.startsWith('/'))
					problem(CHALLENGES_FILE, `${name}: the path must start with / (a full path)`);
				if (c.check.contains !== undefined && typeof c.check.contains !== 'string')
					problem(CHALLENGES_FILE, `${name}: contains must be text`);
			}
			earlier.add(c.id);
		}
	}
} catch (err) {
	problem(
		CHALLENGES_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The words for the typing tests (src/content/typing-words.json): one list per language, each with
// enough different words, and only plain words (no spaces, no digits, no marks) so the tests can add
// punctuation and numbers themselves.
const WORDS_FILE = 'src/content/typing-words.json';
try {
	const lists = JSON.parse(readFileSync(WORDS_FILE, 'utf8'));
	for (const language of ['en', 'ga', 'fr', 'uk']) {
		const words = lists[language];
		if (!Array.isArray(words) || words.length < 50) {
			problem(WORDS_FILE, `"${language}" needs a list of at least 50 words`);
			continue;
		}
		if (new Set(words).size !== words.length) problem(WORDS_FILE, `"${language}" repeats a word`);
		for (const word of words) {
			if (typeof word !== 'string' || !/^[\p{L}']{1,20}$/u.test(word))
				problem(WORDS_FILE, `"${language}": "${word}" is not a plain word (letters only, 1 to 20)`);
		}
	}
} catch (error) {
	problem(WORDS_FILE, `could not be read as JSON: ${error.message}`);
}

// The words for friendly project names (src/content/project-words.json), such as calm-red-fox-river:
// four lists (adjectives, colours, animals, places), each with enough lowercase plain words, and no
// word used twice anywhere (so a name never says the same word twice). A word that could read
// badly must never be added: the short list below is a last check, not a replacement for care.
const PROJECT_WORDS_FILE = 'src/content/project-words.json';
const NOT_ALLOWED = new Set([
	'ass',
	'bum',
	'butt',
	'dead',
	'die',
	'hate',
	'kill',
	'sex',
	'gay',
	'hell'
]);
try {
	const lists = JSON.parse(readFileSync(PROJECT_WORDS_FILE, 'utf8'));
	const seen = new Set();
	for (const group of ['adjectives', 'colours', 'animals', 'places']) {
		const words = lists[group];
		if (!Array.isArray(words) || words.length < 30) {
			problem(PROJECT_WORDS_FILE, `"${group}" needs a list of at least 30 words`);
			continue;
		}
		for (const word of words) {
			if (typeof word !== 'string' || !/^[a-z]{2,12}$/.test(word))
				problem(PROJECT_WORDS_FILE, `"${group}": "${word}" must be 2 to 12 lowercase letters`);
			else if (seen.has(word)) problem(PROJECT_WORDS_FILE, `"${word}" is used more than once`);
			else if (NOT_ALLOWED.has(word)) problem(PROJECT_WORDS_FILE, `"${word}" is not allowed`);
			seen.add(word);
		}
	}
} catch (error) {
	problem(PROJECT_WORDS_FILE, `could not be read as JSON: ${error.message}`);
}

// The typing lessons (src/content/typing.json). It is data, not a page, so it is checked here on its
// own. Lessons use only plain keyboard characters (letters, numbers, symbols and spaces), so every
// character can be typed on any keyboard, and lines are short enough to read at a glance.
const TYPING_FILE = 'src/content/typing.json';
try {
	const { tracks, lessons } = JSON.parse(readFileSync(TYPING_FILE, 'utf8'));
	const trackIds = new Set();
	for (const track of tracks) {
		if (!/^[a-z][a-z0-9-]*$/.test(track.id ?? ''))
			problem(TYPING_FILE, `a track id needs lowercase letters, numbers and dashes`);
		if (trackIds.has(track.id)) problem(TYPING_FILE, `track "${track.id}" is repeated`);
		trackIds.add(track.id);
		if (!track.label || track.label.length > 30)
			problem(TYPING_FILE, `track "${track.id}": the label needs 1 to 30 characters`);
		if (!track.description || track.description.length > 100)
			problem(TYPING_FILE, `track "${track.id}": the description needs 1 to 100 characters`);
		if (typeof track.code !== 'boolean')
			problem(TYPING_FILE, `track "${track.id}": code must be true or false`);
	}
	const lessonIds = new Set();
	for (const lesson of lessons) {
		const name = `lesson "${lesson.id}"`;
		if (!/^[a-z][a-z0-9-]*$/.test(lesson.id ?? ''))
			problem(TYPING_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
		if (lessonIds.has(lesson.id)) problem(TYPING_FILE, `${name} is repeated`);
		lessonIds.add(lesson.id);
		if (!lesson.title || lesson.title.length > 50)
			problem(TYPING_FILE, `${name}: the title needs 1 to 50 characters`);
		if (!trackIds.has(lesson.track))
			problem(TYPING_FILE, `${name}: track "${lesson.track}" is not in the list`);
		if (![1, 2, 3].includes(lesson.level))
			problem(TYPING_FILE, `${name}: the level must be 1, 2 or 3`);
		if (!Array.isArray(lesson.lines) || lesson.lines.length < 1 || lesson.lines.length > 12)
			problem(TYPING_FILE, `${name}: it needs 1 to 12 lines`);
		for (const line of lesson.lines ?? []) {
			// Printable ASCII only: a space up to a tilde. No tabs, no letters with accents.
			if (typeof line !== 'string' || !/^[ -~]{1,60}$/.test(line))
				problem(TYPING_FILE, `${name}: each line needs 1 to 60 plain keyboard characters`);
			else if (line !== line.trim())
				problem(TYPING_FILE, `${name}: a line must not start or end with a space`);
		}
	}
} catch (err) {
	problem(
		TYPING_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The sound library (src/content/sounds.json) is valid, and every file in it is in static/sounds/
// (unlike the pictures, the sound files are in this repository, so they are checked here).
const SOUNDS_FILE = 'src/content/sounds.json';
try {
	const library = JSON.parse(readFileSync(SOUNDS_FILE, 'utf8'));
	const categories = new Set(library.categories.map((c) => c.id));
	const seen = new Set();
	for (const item of library.sounds) {
		const name = `sound "${item.id}"`;
		if (seen.has(item.id)) problem(SOUNDS_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(SOUNDS_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(SOUNDS_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.licence || item.licence.length > 80)
			problem(SOUNDS_FILE, `${name}: licence is needed, at most 80 characters`);
		if (!item.credit || item.credit.length > 80)
			problem(SOUNDS_FILE, `${name}: credit is needed, at most 80 characters`);
		if (!categories.has(item.category))
			problem(SOUNDS_FILE, `${name}: unknown category "${item.category}"`);
		if (typeof item.duration !== 'number' || item.duration <= 0 || item.duration > 30)
			problem(SOUNDS_FILE, `${name}: duration must be a number of seconds, up to 30`);
		if (!/^[a-z0-9][a-z0-9-]*\.ogg$/.test(item.file ?? ''))
			problem(SOUNDS_FILE, `${name}: file must be lowercase, ending .ogg`);
		else if (library.host.startsWith('/') && !existsSync(`static${library.host}/${item.file}`))
			problem(SOUNDS_FILE, `${name}: the file static${library.host}/${item.file} is missing`);
	}
} catch (err) {
	problem(
		SOUNDS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The Python challenges (src/content/python-challenges.json). Each one has a task, a hint, a starting
// program and tests. A test is a list of answers for input() and the exact text the program must print.
// A set id must not be one of the terminal sets, because progress is saved by set id and challenge id.
const PYTHON_FILE = 'src/content/python-challenges.json';
const pythonTriggers = new Set();
try {
	const { sets } = JSON.parse(readFileSync(PYTHON_FILE, 'utf8'));
	const terminalSets = new Set(
		JSON.parse(readFileSync(CHALLENGES_FILE, 'utf8')).sets.map((set) => set.id)
	);
	const seenSets = new Set();
	for (const set of sets) {
		const setName = `set "${set.id}"`;
		if (!/^[a-z0-9-]+$/.test(set.id ?? ''))
			problem(PYTHON_FILE, `${setName}: the id needs lowercase letters, numbers and dashes`);
		if (seenSets.has(set.id) || terminalSets.has(set.id))
			problem(PYTHON_FILE, `${setName}: the id is already used by another set`);
		seenSets.add(set.id);
		pythonTriggers.add(`python-set-${set.id}`);
		if (!set.title || set.title.length > 40)
			problem(PYTHON_FILE, `${setName}: the title needs 1 to 40 characters`);
		if (!set.intro || set.intro.length > 200)
			problem(PYTHON_FILE, `${setName}: the intro needs 1 to 200 characters`);
		if (!Array.isArray(set.challenges) || set.challenges.length === 0)
			problem(PYTHON_FILE, `${setName}: needs at least one challenge`);
		const earlier = new Set();
		for (const c of set.challenges ?? []) {
			const name = `${setName}, challenge "${c.id}"`;
			if (!/^[a-z0-9-]+$/.test(c.id ?? ''))
				problem(PYTHON_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
			if (earlier.has(c.id)) problem(PYTHON_FILE, `${name} is repeated`);
			earlier.add(c.id);
			if (!c.title || c.title.length > 60)
				problem(PYTHON_FILE, `${name}: the title needs 1 to 60 characters`);
			if (!c.task || c.task.length > 600)
				problem(PYTHON_FILE, `${name}: the task needs 1 to 600 characters`);
			if (!c.hint || c.hint.length > 250)
				problem(PYTHON_FILE, `${name}: the hint needs 1 to 250 characters`);
			if (typeof c.starter !== 'string' || c.starter.length > 2000)
				problem(PYTHON_FILE, `${name}: the starter needs text of up to 2000 characters`);
			if (!Array.isArray(c.tests) || c.tests.length === 0)
				problem(PYTHON_FILE, `${name}: needs at least one test`);
			for (const t of c.tests ?? []) {
				if (!Array.isArray(t.inputs) || !t.inputs.every((i) => typeof i === 'string'))
					problem(PYTHON_FILE, `${name}: a test's inputs must be a list of text`);
				if (typeof t.output !== 'string' || t.output === '')
					problem(PYTHON_FILE, `${name}: a test needs its output as text`);
			}
			for (const field of ['uses', 'avoid'])
				for (const word of c[field] ?? [])
					if (!/^[a-z_]+$/.test(word))
						problem(PYTHON_FILE, `${name}: "${field}" has a word that is not lower case letters`);
		}
	}
} catch (err) {
	problem(
		PYTHON_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The sound challenges (src/content/sound-challenges.json). A set is for one tool ("effect" or
// "lab" or "beat"). A challenge is a list of checks (see src/lib/sound-challenges.ts). Set ids must not repeat
// across the terminal, Python and sound files, because progress is saved by set id and challenge id.
const SOUND_FILE = 'src/content/sound-challenges.json';
const soundTriggers = new Set();
const EFFECT_NUMBERS = new Set([
	'volume',
	'frequency',
	'slide',
	'deltaSlide',
	'pitchJump',
	'pitchJumpTime',
	'shapeCurve',
	'noise',
	'modulation',
	'attack',
	'decay',
	'sustain',
	'release',
	'sustainVolume',
	'repeatTime',
	'tremolo',
	'bitCrush',
	'delay',
	'filter',
	'seconds'
]);
const LAB_NUMBERS = new Set([
	'frequency',
	'volume',
	'speed',
	'seconds',
	'heardFrequency',
	'heardSeconds'
]);
const BEAT_NUMBERS = new Set(['tempo', 'swing', 'tracks', 'patterns', 'song', 'notes', 'hits']);
const SONG_NUMBERS = new Set([
	'tempo',
	'swing',
	'bars',
	'instrumentLanes',
	'activeLanes',
	'filledBars',
	'reuse',
	'notes'
]);
const BEAT_DRUMS = new Set(
	JSON.parse(readFileSync('src/content/instruments.json', 'utf8')).drums.map((drum) => drum.id)
);
try {
	const { sets } = JSON.parse(readFileSync(SOUND_FILE, 'utf8'));
	const otherSets = new Set([
		...JSON.parse(readFileSync(CHALLENGES_FILE, 'utf8')).sets.map((set) => set.id),
		...JSON.parse(readFileSync(PYTHON_FILE, 'utf8')).sets.map((set) => set.id)
	]);
	const seenSets = new Set();
	for (const set of sets) {
		const setName = `set "${set.id}"`;
		if (!/^[a-z0-9-]+$/.test(set.id ?? ''))
			problem(SOUND_FILE, `${setName}: the id needs lowercase letters, numbers and dashes`);
		if (seenSets.has(set.id) || otherSets.has(set.id))
			problem(SOUND_FILE, `${setName}: the id is already used by another set`);
		seenSets.add(set.id);
		soundTriggers.add(`sound-set-${set.id}`);
		if (!['effect', 'lab', 'beat', 'song'].includes(set.tool))
			problem(SOUND_FILE, `${setName}: "tool" must be "effect", "lab", "beat" or "song"`);
		if (!set.title || set.title.length > 40)
			problem(SOUND_FILE, `${setName}: the title needs 1 to 40 characters`);
		if (!set.intro || set.intro.length > 200)
			problem(SOUND_FILE, `${setName}: the intro needs 1 to 200 characters`);
		if (!Array.isArray(set.challenges) || set.challenges.length === 0)
			problem(SOUND_FILE, `${setName}: needs at least one challenge`);
		const numbers =
			set.tool === 'lab'
				? LAB_NUMBERS
				: set.tool === 'beat'
					? BEAT_NUMBERS
					: set.tool === 'song'
						? SONG_NUMBERS
						: EFFECT_NUMBERS;
		const earlier = new Set();
		for (const c of set.challenges ?? []) {
			const name = `${setName}, challenge "${c.id}"`;
			if (!/^[a-z0-9-]+$/.test(c.id ?? ''))
				problem(SOUND_FILE, `${name}: the id needs lowercase letters, numbers and dashes`);
			if (earlier.has(c.id)) problem(SOUND_FILE, `${name} is repeated`);
			earlier.add(c.id);
			if (!c.title || c.title.length > 60)
				problem(SOUND_FILE, `${name}: the title needs 1 to 60 characters`);
			if (!c.task || c.task.length > 600)
				problem(SOUND_FILE, `${name}: the task needs 1 to 600 characters`);
			if (!c.hint || c.hint.length > 250)
				problem(SOUND_FILE, `${name}: the hint needs 1 to 250 characters`);
			if (!c.where || c.where.length > 160)
				problem(SOUND_FILE, `${name}: "where" needs 1 to 160 characters (which sliders to use)`);
			if (!c.learned || c.learned.length > 250)
				problem(
					SOUND_FILE,
					`${name}: "learned" needs 1 to 250 characters (what the member learns)`
				);
			if (!Array.isArray(c.checks) || c.checks.length === 0)
				problem(SOUND_FILE, `${name}: needs at least one check`);
			for (const check of c.checks ?? []) {
				if (!check.message || check.message.length > 160)
					problem(SOUND_FILE, `${name}: a check needs a message of 1 to 160 characters`);
				if (check.what === 'number') {
					if (!numbers.has(check.of))
						problem(SOUND_FILE, `${name}: "${check.of}" is not a number the ${set.tool} tool has`);
					if (typeof check.min !== 'number' && typeof check.max !== 'number')
						problem(SOUND_FILE, `${name}: a "number" check needs a min or a max`);
				} else if (check.what === 'one-of') {
					if (check.of !== 'shape' || set.tool === 'beat' || set.tool === 'song')
						problem(SOUND_FILE, `${name}: a "one-of" check is only for "shape" (effect and lab)`);
					if (!Array.isArray(check.is) || check.is.length === 0)
						problem(SOUND_FILE, `${name}: a "one-of" check needs a list in "is"`);
				} else if (check.what === 'lane-clip') {
					if (set.tool !== 'song')
						problem(SOUND_FILE, `${name}: "lane-clip" is only for the song tool`);
					if (check.lane !== 'drums' && check.lane !== 'instrument')
						problem(SOUND_FILE, `${name}: "lane" must be "drums" or "instrument"`);
					for (const list of [check.bars, check.empty ?? []])
						if (
							!Array.isArray(list) ||
							!list.every((bar) => Number.isInteger(bar) && bar >= 0 && bar < 64)
						)
							problem(SOUND_FILE, `${name}: bars need a list of whole numbers from 0 to 63`);
					if (!Array.isArray(check.bars) || check.bars.length === 0)
						problem(SOUND_FILE, `${name}: "bars" needs at least one bar`);
				} else if (check.what === 'drum-on') {
					if (set.tool !== 'beat')
						problem(SOUND_FILE, `${name}: "drum-on" is only for the beat tool`);
					if (!BEAT_DRUMS.has(check.drum))
						problem(SOUND_FILE, `${name}: "${check.drum}" is not a drum the beat maker has`);
					if (
						!Array.isArray(check.steps) ||
						check.steps.length === 0 ||
						!check.steps.every((step) => Number.isInteger(step) && step >= 0 && step < 16)
					)
						problem(SOUND_FILE, `${name}: "steps" needs a list of whole numbers from 0 to 15`);
				} else if (check.what === 'rises' || check.what === 'falls') {
					if (set.tool !== 'effect')
						problem(SOUND_FILE, `${name}: "${check.what}" is only for the effect tool`);
				} else {
					problem(SOUND_FILE, `${name}: "${check.what}" is not a kind of check`);
				}
			}
		}
	}
} catch (err) {
	problem(SOUND_FILE, `could not be read: ${err instanceof Error ? err.message : 'unknown error'}`);
}

// Every terminal achievement names a trigger that /api/terminal-badges can give: terminal-run,
// terminal-install, terminal-legend, terminal-<challenge id> or terminal-set-<set id>
try {
	const triggers = new Set(['terminal-run', 'terminal-install', 'terminal-legend']);
	for (const set of JSON.parse(readFileSync(CHALLENGES_FILE, 'utf8')).sets) {
		triggers.add(`terminal-set-${set.id}`);
		for (const c of set.challenges) triggers.add(`terminal-${c.id}`);
	}
	for (const a of JSON.parse(readFileSync(ACHIEVEMENTS_FILE, 'utf8')).achievements)
		if (a.auto?.startsWith('terminal-') && !triggers.has(a.auto))
			problem(ACHIEVEMENTS_FILE, `achievement "${a.id}": no terminal challenge gives "${a.auto}"`);
	for (const a of JSON.parse(readFileSync(ACHIEVEMENTS_FILE, 'utf8')).achievements)
		if (a.auto?.startsWith('python-') && !pythonTriggers.has(a.auto))
			problem(ACHIEVEMENTS_FILE, `achievement "${a.id}": no Python set gives "${a.auto}"`);
	for (const a of JSON.parse(readFileSync(ACHIEVEMENTS_FILE, 'utf8')).achievements)
		if (a.auto?.startsWith('sound-') && !soundTriggers.has(a.auto))
			problem(ACHIEVEMENTS_FILE, `achievement "${a.id}": no sound set gives "${a.auto}"`);
} catch {
	// An unreadable file is reported above
}

// Every sound a rarity names is in the sound library
try {
	const known = new Set(
		JSON.parse(readFileSync(SOUNDS_FILE, 'utf8')).sounds.map((sound) => sound.id)
	);
	for (const rarity of RARITIES)
		for (const id of [rarity.hoverSound, rarity.popSound, rarity.fanfare])
			if (id !== undefined && !known.has(id))
				problem(
					'src/lib/rarity.ts',
					`rarity "${rarity.id}": the sound "${id}" is not in the library`
				);
} catch {
	// An unreadable library is reported above
}

// The picture library (src/content/images.json) is valid. The picture files themselves are only in
// the R2 bucket (uploaded by hand), not in this repository, so the files are not checked here.
const IMAGES_FILE = 'src/content/images.json';
let IMAGE_ADDRESS = 'https://images.carrickdojo.com/';
try {
	const library = JSON.parse(readFileSync(IMAGES_FILE, 'utf8'));
	if (!/^https:\/\/[a-z0-9.-]+$/.test(library.host ?? ''))
		problem(IMAGES_FILE, 'host must be an https address with no slash at the end');
	IMAGE_ADDRESS = `${library.host}/`;
	const categories = new Set(library.categories.map((c) => c.id));
	const seen = new Set();
	for (const item of library.images) {
		const name = `image "${item.id}"`;
		if (seen.has(item.id)) problem(IMAGES_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(IMAGES_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(IMAGES_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.alt || item.alt.length > 125 || /["<>]/.test(item.alt))
			problem(IMAGES_FILE, `${name}: alt text is needed, at most 125 characters, no quotes or <>`);
		if (!item.licence || item.licence.length > 80)
			problem(IMAGES_FILE, `${name}: licence is needed, at most 80 characters`);
		if (!item.credit || item.credit.length > 80)
			problem(IMAGES_FILE, `${name}: credit is needed, at most 80 characters`);
		if (
			!Array.isArray(item.tags) ||
			item.tags.length < 1 ||
			cleanTags(item.tags.join(',')).join(',') !== item.tags.join(',')
		)
			problem(
				IMAGES_FILE,
				`${name}: tags must be a list of 1 to 10 clean tags (lowercase letters, digits, dashes, 2 to 20 characters, no repeats)`
			);
		if (!categories.has(item.category))
			problem(IMAGES_FILE, `${name}: unknown category "${item.category}"`);
		for (const side of ['width', 'height'])
			if (!Number.isInteger(item[side]) || item[side] < 1 || item[side] > 2000)
				problem(IMAGES_FILE, `${name}: ${side} must be a whole number from 1 to 2000`);
		if (
			!new RegExp(`^[a-z0-9][a-z0-9-]*\\.(${Object.keys(IMAGE_TYPES).join('|')})$`).test(
				item.file ?? ''
			)
		) {
			problem(IMAGES_FILE, `${name}: file must be lowercase, ending .svg, .webp or .png`);
			continue;
		}
	}
} catch (err) {
	problem(
		IMAGES_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The sound library (src/content/library-sounds.json) is valid. The sound files themselves are only in
// the R2 sounds bucket, not in this repository, so the files are not checked here. (The list of
// sounds may be empty: most sounds are added on the Manage sounds page and live in the database.)
const LIBRARY_SOUNDS_FILE = 'src/content/library-sounds.json';
let SOUND_ADDRESS = 'https://sounds.carrickdojo.com/';
try {
	const library = JSON.parse(readFileSync(LIBRARY_SOUNDS_FILE, 'utf8'));
	if (!/^https:\/\/[a-z0-9.-]+$/.test(library.host ?? ''))
		problem(LIBRARY_SOUNDS_FILE, 'host must be an https address with no slash at the end');
	SOUND_ADDRESS = `${library.host}/`;
	const categories = new Set(library.categories.map((c) => c.id));
	for (const category of library.categories)
		if (!/^[a-z][a-z0-9-]*$/.test(category.id ?? '') || !category.label)
			problem(LIBRARY_SOUNDS_FILE, `group "${category.id}": needs an id (lowercase) and a label`);
	const seen = new Set();
	for (const item of library.sounds) {
		const name = `sound "${item.id}"`;
		if (seen.has(item.id)) problem(LIBRARY_SOUNDS_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(LIBRARY_SOUNDS_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(LIBRARY_SOUNDS_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.description || item.description.length > 125 || /["<>]/.test(item.description))
			problem(
				LIBRARY_SOUNDS_FILE,
				`${name}: description is needed (what it sounds like), at most 125 characters, no quotes or <>`
			);
		if (!item.licence || item.licence.length > 80)
			problem(LIBRARY_SOUNDS_FILE, `${name}: licence is needed, at most 80 characters`);
		if (!item.credit || item.credit.length > 80)
			problem(LIBRARY_SOUNDS_FILE, `${name}: credit is needed, at most 80 characters`);
		if (
			!Array.isArray(item.tags) ||
			item.tags.length < 1 ||
			cleanTags(item.tags.join(',')).join(',') !== item.tags.join(',')
		)
			problem(LIBRARY_SOUNDS_FILE, `${name}: tags must be a list of 1 to 10 clean tags`);
		if (!categories.has(item.category))
			problem(LIBRARY_SOUNDS_FILE, `${name}: unknown group "${item.category}"`);
		if (typeof item.seconds !== 'number' || item.seconds <= 0 || item.seconds > 10)
			problem(LIBRARY_SOUNDS_FILE, `${name}: seconds must be a number above 0 and at most 10`);
		if (!/^[a-z0-9][a-z0-9-]*\.wav$/.test(item.file ?? ''))
			problem(LIBRARY_SOUNDS_FILE, `${name}: file must be lowercase and end .wav`);
	}
} catch (err) {
	problem(
		LIBRARY_SOUNDS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// The snippets file (src/content/snippets.json) is valid: known categories, no repeated IDs, each
// one has some code, nothing is too big, and nothing reaches the network (the sandbox blocks it
// anyway, so it would only be broken)
const SNIPPETS_FILE = 'src/content/snippets.json';
try {
	const snippets = JSON.parse(readFileSync(SNIPPETS_FILE, 'utf8'));
	const categories = new Set(snippets.categories.map((c) => c.id));
	const seen = new Set();
	for (const item of snippets.snippets) {
		const name = `snippet "${item.id}"`;
		if (seen.has(item.id)) problem(SNIPPETS_FILE, `${name}: the id is used twice`);
		seen.add(item.id);
		if (!/^[a-z][a-z0-9-]*$/.test(item.id ?? ''))
			problem(SNIPPETS_FILE, `${name}: id needs lowercase letters, digits and dashes`);
		if (!item.title || item.title.length > 40)
			problem(SNIPPETS_FILE, `${name}: title is needed, at most 40 characters`);
		if (!item.description || item.description.length > 120)
			problem(SNIPPETS_FILE, `${name}: description is needed, at most 120 characters`);
		if (item.credit !== undefined && (typeof item.credit !== 'string' || item.credit.length > 120))
			problem(SNIPPETS_FILE, `${name}: credit must be text, at most 120 characters`);
		if (item.needs !== undefined && !snippets.snippets.some((other) => other.id === item.needs))
			problem(SNIPPETS_FILE, `${name}: needs "${item.needs}", which does not exist`);
		if (!categories.has(item.category))
			problem(SNIPPETS_FILE, `${name}: unknown category "${item.category}"`);
		if (item.kind !== 'snippet' && item.kind !== 'example')
			problem(SNIPPETS_FILE, `${name}: kind must be "snippet" or "example"`);
		if (!item.html && !item.css && !item.js)
			problem(SNIPPETS_FILE, `${name}: needs html, css or js`);
		for (const part of ['html', 'css', 'js']) {
			const code = item[part] ?? '';
			if (typeof code !== 'string') problem(SNIPPETS_FILE, `${name}: ${part} must be text`);
			else if (code.length > 24000)
				problem(SNIPPETS_FILE, `${name}: ${part} is over 24000 characters`);
			else if (
				/<script[^>]*\ssrc=|<link\b|@import|(?:src|href)=["']https?:|<img[^>]*\ssrc=["'](?!data:)|url\(\s*["']?(?!data:|#)/i.test(
					code
						.replaceAll(IMAGE_ADDRESS, 'data:')
						.replaceAll(SOUND_ADDRESS, 'data:')
						.replaceAll(FONT_ADDRESS, 'data:')
				)
			)
				problem(
					SNIPPETS_FILE,
					`${name}: ${part} loads something from outside (the sandbox has no network, so it would be broken). Pictures must be data: addresses or SVG`
				);
		}
	}
} catch (err) {
	problem(
		SNIPPETS_FILE,
		`could not be read: ${err instanceof Error ? err.message : 'unknown error'}`
	);
}

// Any problem stops the build (exit code 1 tells pnpm that the check failed)
if (problems.length > 0) {
	console.error(`Content check found ${problems.length} problem(s):`);
	for (const message of problems) console.error(`  ${message}`);
	process.exit(1);
}
console.log(`Content check: ${contentFiles().length} pages are fine.`);
