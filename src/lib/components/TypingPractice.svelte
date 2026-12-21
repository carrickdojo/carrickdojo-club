<script lang="ts">
	// The typing tool's frame: a toolbar with the test settings, the text area, and a bar along the
	// bottom. It is built the same way as the pixel art tool and the web page tool (one box, a
	// toolbar of ToolButtons, a help line, full screen), so the tools feel like one family.
	//
	// What works: the time test (random words, or quotes), and a quote, a poem or a piece of code. You
	// type straight through, a wrong letter is marked but the cursor carries on, and Backspace takes
	// letters back. In a poem or code you press Enter at the end of each line. The texts come from
	// src/content/typing-texts, and only reviewed ones are on the live site. The "choose texts" panel
	// switches categories and poems on and off (kept in the browser).
	//
	// Nothing is stored unless the member presses "Save this session" on the results screen. Then
	// the numbers (never the words typed) go to the page's `save` action, which checks them again
	// (see cleanSession in src/lib/typing.ts). If they don't save, the test is forgotten.
	//
	// Typing goes into a real (invisible) text box laid over the text, not into key presses. That way
	// the browser does the hard parts for us: accents, dead keys, AltGr, Cyrillic and phone keyboards.
	// For screen readers the box has a label, the whole text is read once as its description, and the
	// shown text is hidden from them so they don't hear every letter.
	//
	// Colours come from the site theme (bg, fg, muted, accent), so day and night both work. Nothing
	// here moves.
	import { onMount, tick as nextTick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import AtSignIcon from '@lucide/svelte/icons/at-sign';
	import { celebration } from '#lib/celebration.svelte.ts';
	import CircleHelpIcon from '@lucide/svelte/icons/circle-help';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import ExpandIcon from '@lucide/svelte/icons/expand';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import HashIcon from '@lucide/svelte/icons/hash';
	import QuoteIcon from '@lucide/svelte/icons/quote';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import ShrinkIcon from '@lucide/svelte/icons/shrink';
	import TypeIcon from '@lucide/svelte/icons/type';
	import texts from 'virtual:typing-texts';
	import ToolButton from '#lib/components/ToolButton.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { focus } from '#lib/focus.svelte.ts';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';
	import { help, helpAttrs } from '#lib/help.svelte.ts';
	import { TYPING_HELP } from '#lib/pixel-help.ts';
	import TypingChart from '#lib/components/TypingChart.svelte';
	import {
		buildSample,
		consistency,
		makeText,
		newKeys,
		pickQuote,
		QUOTE_LENGTHS,
		quotesText,
		score,
		TIMED_WORDS,
		type Quote,
		type Sample,
		type Score
	} from '#lib/typing-engine.ts';
	import { MAX_GAP_MS, MAX_PAIRS, testId, type KeyStat, type TestKind } from '#lib/typing.ts';

	// What the server said after a Save (the page passes its `form` in). It is the shape of the `save`
	// action in src/routes/(member)/typing/+page.server.ts.
	type SaveForm =
		| {
				saved?: boolean;
				wpm?: number;
				accuracy?: number;
				unlocked?: { id: string; title: string }[];
				saveError?: string;
		  }
		| null
		| undefined;
	let { form }: { form?: SaveForm } = $props();

	// Where the choice of texts is kept in the browser
	const OFF_KEY = 'typing:texts-off';

	// What the test is. Each mode has its own choices: seconds for time, a length for a quote. A poem
	// and code are picked from a list instead. (Zen and learn are not designed yet.)
	const MODES = [
		{
			id: 'time',
			label: 'time',
			choices: [15, 30, 60, 120].map((value) => ({ value, label: String(value) }))
		},
		{
			id: 'quote',
			label: 'quote',
			choices: QUOTE_LENGTHS.map((item) => ({ value: item.value, label: item.label }))
		},
		{ id: 'poem', label: 'poem', choices: [] },
		{ id: 'code', label: 'code', choices: [] }
	] as const;

	// The languages for the text, with the keyboard each one is typed on and a line to show
	const LANGUAGES = [
		{
			id: 'en',
			name: 'English',
			keyboard: 'Irish / UK keyboard (QWERTY)',
			sample: 'the quick brown fox jumps over the lazy dog and runs away'
		},
		{
			id: 'ga',
			name: 'Gaeilge (Irish)',
			keyboard: 'Irish / UK keyboard (QWERTY). Fadas: hold AltGr and press the vowel.',
			sample: 'tá an madra mór ag rith go tapa trí na páirceanna glasa'
		},
		{
			id: 'fr',
			name: 'Français (French)',
			keyboard: 'French keyboard (AZERTY)',
			sample: 'le petit garçon écrit une lettre à son ami près de la forêt'
		},
		{
			id: 'uk',
			name: 'Українська (Ukrainian)',
			keyboard: 'Ukrainian keyboard',
			sample: 'маленький кіт швидко біжить через зелений двір до дому'
		}
	] as const;

	let mode = $state<(typeof MODES)[number]['id']>('time');
	let amount = $state(15);
	let language = $state<(typeof LANGUAGES)[number]['id']>('en');
	let punctuation = $state(false);
	let numbers = $state(false);
	// What a timed test is made of: random words, or quotes
	let source = $state<'words' | 'quotes'>('words');

	let modeInfo = $derived(MODES.find((item) => item.id === mode) ?? MODES[0]);
	let languageInfo = $derived(LANGUAGES.find((item) => item.id === language) ?? LANGUAGES[0]);

	function pickMode(id: (typeof MODES)[number]['id']): void {
		mode = id;
		const first = MODES.find((item) => item.id === id)?.choices[0];
		if (first) amount = first.value;
	}

	// ---- the texts ----
	// Texts the member has switched off in the "choose texts" panel, such as "quote:computing" (a
	// quote category), "poem:en-poem-donne-the-flea" or "code:yaml". It is kept in the browser.
	let off = $state<string[]>([]);
	let panelOpen = $state(false);
	// The poem picked in the poem test ('' means any poem), and the kind of code ('' means any)
	let poemPick = $state('');
	let codePick = $state('');
	onMount(() => {
		try {
			const saved: unknown = JSON.parse(localStorage.getItem(OFF_KEY) ?? '[]');
			if (Array.isArray(saved))
				off = saved.filter((item) => typeof item === 'string').slice(0, 500);
		} catch {
			// Storage is missing or full: the choice just isn't remembered
		}
	});
	function setOff(next: string[]): void {
		off = next;
		try {
			localStorage.setItem(OFF_KEY, JSON.stringify(next));
		} catch {
			// not remembered, and that is fine
		}
	}

	// What is on offer, before and after the member's choices. (On the live site only reviewed texts
	// are in the list at all.) Quotes and poems follow the language, code is the same for everyone.
	const keyOf = (item: (typeof texts)[number]): string =>
		item.kind === 'quote'
			? `quote:${item.topic}`
			: item.kind === 'poem'
				? `poem:${item.id}`
				: `code:${item.topic}`;
	let offered = $derived(
		texts.filter((item) => item.kind === 'code' || item.language === language)
	);
	let allowed = $derived(offered.filter((item) => !off.includes(keyOf(item))));
	let quotes = $derived<Quote[]>(allowed.filter((item) => item.kind === 'quote'));
	let poems = $derived(allowed.filter((item) => item.kind === 'poem'));
	let snippets = $derived(allowed.filter((item) => item.kind === 'code'));
	// The groups in the panel: a heading, and a checkbox for each thing that can be switched
	let groups = $derived(
		[
			{ name: 'Quotes', kind: 'quote' },
			{ name: 'Poems', kind: 'poem' },
			{ name: 'Code', kind: 'code' }
		].map((group) => {
			const things: Record<string, { label: string; count: number }> = {};
			for (const item of offered.filter((entry) => entry.kind === group.kind)) {
				const key = keyOf(item);
				const label = item.kind === 'poem' ? `${item.title}, ${item.author}` : item.topic;
				things[key] = { label, count: (things[key]?.count ?? 0) + 1 };
			}
			return { ...group, things: Object.entries(things) };
		})
	);
	// Switches one thing on or off. The last one that is on in a group can't be switched off, so
	// there is always something to type.
	function toggleText(key: string, kind: string): void {
		if (off.includes(key)) return setOff(off.filter((item) => item !== key));
		const group = groups.find((item) => item.kind === kind);
		const stillOn = group?.things.filter(([other]) => other !== key && !off.includes(other)) ?? [];
		if (stillOn.length > 0) setOff([...off, key]);
	}
	// True when something is switched off here (the button in the toolbar shows a dot)
	let somethingOff = $derived(offered.some((item) => off.includes(keyOf(item))));

	// The poems and code kinds to pick from in the toolbar
	let poemChoices = $derived(poems);
	let codeKinds = $derived([...new Set(snippets.map((item) => item.topic))]);
	// True when the text is fixed as written, so punctuation and numbers can't change it
	let fixedText = $derived(mode !== 'time' || source === 'quotes');
	// True when the test needs texts and there are none to use
	let noTexts = $derived(
		(mode === 'quote' || (mode === 'time' && source === 'quotes')) && quotes.length === 0
			? true
			: mode === 'poem'
				? poems.length === 0
				: mode === 'code'
					? snippets.length === 0
					: false
	);
	// What is being typed, so its title and source can be shown
	let current = $state<{ title: string; source: string; test: TestKind }>();

	// ---- the test ----
	// True when there is a test to type
	let playable = $derived(!noTexts);
	// The text to type, and what has been typed so far
	let target = $state('');
	let typed = $state('');
	// Key presses that were right and wrong (a mistake that is fixed later still counts)
	let hits = 0;
	let misses = 0;
	// When the first key was pressed (null until then), and how many seconds are left (time test)
	let startedAt = $state<number | null>(null);
	let secondsLeft = $state(0);
	let liveWpm = $state(0);
	let timer: ReturnType<typeof setInterval> | undefined;
	// What happened in each second, for the chart (and the numbers at the last sample)
	let samples: Sample[] = [];
	let typedAtLastSample = 0;
	let missesThisSecond = 0;
	// The result, once the test is over
	let result = $state<{
		score: Score;
		samples: Sample[];
		seconds: number;
		consistency: number | null;
		label: string;
		// The numbers to save, as text, for the Save form
		payload: string;
	} | null>(null);
	let againButton = $state<HTMLButtonElement>();
	// Per-key numbers for the saved session: for each letter that was wanted, how many right presses,
	// wrong presses and milliseconds (right presses only), and which wrong letters were typed for it
	let keys: Record<string, KeyStat> = {};
	let pairs: Record<string, number> = {};
	let lastKeyAt: number | null = null;
	// Places in the text where the spaces were put in for you (code indentation). They are not key
	// presses, so they are left out of the speed, the accuracy and the key stats.
	let skippedAt: number[] = [];
	// Waiting for the server to answer a Save, and what it said
	let saving = $state(false);
	let saved = $state<{
		wpm: number;
		accuracy: number;
		unlocked: { id: string; title: string }[];
	}>();
	let saveError = $state('');
	let box = $state<HTMLTextAreaElement>();
	let stage = $state<HTMLElement>();
	let focused = $state(false);
	// True while an accent or other dead key is half typed, so we wait for the finished letter
	let composing = false;

	function restart(): void {
		clearInterval(timer);
		startedAt = null;
		hits = 0;
		misses = 0;
		samples = [];
		typedAtLastSample = 0;
		missesThisSecond = 0;
		keys = {};
		pairs = {};
		lastKeyAt = null;
		skippedAt = [];
		saved = undefined;
		saveError = '';
		typed = '';
		result = null;
		liveWpm = 0;
		secondsLeft = mode === 'time' ? amount : 0;
		current = undefined;
		if (!playable) {
			target = '';
		} else if (mode === 'quote') {
			const pick = pickQuote(quotes, amount);
			target = pick?.text ?? '';
			current = {
				title: '',
				source: pick?.source ?? '',
				test: { mode: 'quote', amount, language }
			};
		} else if (mode === 'poem') {
			// The poem picked, or a random one if none is picked (or the picked one is switched off)
			const pool = poems.some((item) => item.id === poemPick)
				? poems.filter((item) => item.id === poemPick)
				: poems;
			const pick = pool[Math.floor(Math.random() * pool.length)];
			target = pick?.text ?? '';
			current = {
				title: `${pick?.title}, ${pick?.author}`,
				source: pick?.source ?? '',
				test: { mode: 'poem', amount: 0, language, name: pick?.id }
			};
		} else if (mode === 'code') {
			const pool = snippets.some((item) => item.topic === codePick)
				? snippets.filter((item) => item.topic === codePick)
				: snippets;
			const pick = pool[Math.floor(Math.random() * pool.length)];
			target = pick?.text ?? '';
			current = {
				title: pick?.title ?? '',
				source: '',
				test: { mode: 'code', amount: 0, language: 'en', name: pick?.topic }
			};
		} else if (source === 'quotes') {
			target = quotesText(quotes);
		} else {
			target = makeText({ language, count: TIMED_WORDS, punctuation, numbers });
		}
		if (box) box.value = '';
	}

	// React to what the server said about a Save
	$effect(() => {
		const answer = form;
		untrack(() => {
			if (answer?.saved) {
				saved = {
					wpm: answer.wpm ?? 0,
					accuracy: answer.accuracy ?? 0,
					unlocked: answer.unlocked ?? []
				};
				saveError = '';
				// A new achievement gets its celebration
				if (saved.unlocked.length > 0) void celebration.refresh();
				// The Save button has gone, so keyboard focus moves on to Try again
				void nextTick().then(() => againButton?.focus());
			} else if (answer?.saveError) {
				saveError = answer.saveError;
			}
		});
	});

	// Any change to the settings starts a new test. (This runs in the browser only, so the server
	// and the browser never disagree about the random words.)
	$effect(() => {
		void [mode, amount, language, punctuation, numbers, source, poemPick, codePick, off];
		untrack(restart);
	});

	// Adds a sample for second `second`, which covers `span` seconds (1, or less for the last part
	// second)
	// The text and what is typed, without the spaces that were put in for you
	function plain(text: string): string {
		return skippedAt.length === 0
			? text
			: [...text].filter((_, i) => !skippedAt.includes(i)).join('');
	}
	// The score so far, leaving out the spaces that were put in for you
	function scoreNow(ms: number): ReturnType<typeof score> {
		return score(plain(target), plain(typed), hits, misses, ms);
	}

	function addSample(second: number, span: number, elapsedMs: number): void {
		const correct = scoreNow(elapsedMs).correct;
		const typedCount = typed.length - skippedAt.length;
		samples.push(
			buildSample(second, span, elapsedMs, correct, typedCount, typedAtLastSample, missesThisSecond)
		);
		typedAtLastSample = typedCount;
		missesThisSecond = 0;
	}

	// Makes a sample for every whole second that has gone by. (The clock ticks four times a second,
	// so a second is never missed, even if the page was busy for a moment.)
	function catchUp(ms: number): void {
		const whole = Math.floor(ms / 1000);
		while (samples.length < whole) addSample(samples.length + 1, 1, (samples.length + 1) * 1000);
	}

	function finish(): void {
		clearInterval(timer);
		const ms = startedAt === null ? 0 : performance.now() - startedAt;
		// A timed test is scored over its full length, even if the last tick came a moment late
		const counted = mode === 'time' ? Math.min(ms, amount * 1000) : ms;
		catchUp(counted);
		// The part second at the end gets a point of its own, if it is long enough to mean something
		const rest = counted - samples.length * 1000;
		if (rest >= 250) addSample(samples.length + 1, rest / 1000, counted);
		const done = scoreNow(counted);
		// What this test is called when it is saved (time and quote tests are named by their settings)
		const kind: TestKind = current?.test ?? {
			mode: source === 'quotes' ? 'timeq' : 'time',
			amount,
			language
		};
		const name =
			mode === 'poem'
				? `poem · ${current?.title}`
				: mode === 'code'
					? `code · ${kind.name} · ${current?.title}`
					: mode === 'quote'
						? `quote ${QUOTE_LENGTHS.find((item) => item.value === amount)?.label ?? ''} · ${languageInfo.name.split(' ')[0]}`
						: `time ${amount}${source === 'quotes' ? ' · quotes' : ''} · ${languageInfo.name.split(' ')[0]}`;
		const spread = consistency(samples);
		result = {
			score: done,
			samples,
			seconds: counted / 1000,
			consistency: spread,
			label: name,
			payload: JSON.stringify({
				lesson: testId(kind),
				ms: Math.round(counted),
				hits,
				misses,
				correct: done.correct,
				keys,
				pairs,
				consistency: spread,
				punctuation,
				numbers
			})
		};
		// The text box goes away, so keyboard focus moves to the button that starts the next test
		void nextTick().then(() => againButton?.focus());
	}

	// Adds the new letters (from position `from` of `value`) to the per-key numbers. The time since
	// the last key goes to the key that was wanted, if it was pressed right (a long pause, such as
	// looking away, counts as at most MAX_GAP_MS).
	function countKeys(from: number, value: string): void {
		const now = performance.now();
		let gap = lastKeyAt === null ? 0 : Math.round(Math.min(now - lastKeyAt, MAX_GAP_MS));
		lastKeyAt = now;
		for (let i = from; i < value.length; i++) {
			const wanted = target[i] ?? '';
			const stat = (keys[wanted] ??= [0, 0, 0]);
			if (value[i] === wanted) {
				stat[0] += 1;
				stat[2] += gap;
			} else {
				stat[1] += 1;
				const pair = wanted + (value[i] ?? '');
				// A new kind of mix-up is dropped once the list is full
				if (pair in pairs || Object.keys(pairs).length < MAX_PAIRS) {
					pairs[pair] = (pairs[pair] ?? 0) + 1;
				}
			}
			// Letters that arrive together share the one gap
			gap = 0;
		}
	}

	// Called whenever the text box changes
	function sync(): void {
		if (!box || composing || result || !target) return;
		// NFC: an accent typed as a letter and a separate mark counts as the one letter it looks like
		let value = box.value.normalize('NFC').slice(0, target.length);
		// What the member typed, before any spaces are put in for them
		const keyed = value;
		// Backspacing over put-in spaces takes them out of the list
		skippedAt = skippedAt.filter((place) => place < value.length);
		// In code, the spaces at the start of the next line are put in for you. They are not counted.
		if (
			mode === 'code' &&
			value.length > typed.length &&
			value.endsWith('\n') &&
			value === target.slice(0, value.length)
		) {
			while (target[value.length] === ' ') {
				skippedAt.push(value.length);
				value += ' ';
			}
		}
		if (value !== box.value) box.value = value;
		if (value === typed) return;
		if (startedAt === null && value.length > 0) {
			startedAt = performance.now();
			timer = setInterval(tick, 250);
		}
		const added = newKeys(target, typed, keyed);
		hits += added.hits;
		misses += added.misses;
		missesThisSecond += added.misses;
		countKeys(typed.length, keyed);
		typed = value;
		// A words test (or a timed one that ran out of words) ends with the last letter
		if (typed.length >= target.length) finish();
	}

	function tick(): void {
		if (startedAt === null) return;
		const ms = performance.now() - startedAt;
		catchUp(Math.min(ms, mode === 'time' ? amount * 1000 : ms));
		if (mode === 'time') {
			secondsLeft = Math.max(0, Math.ceil(amount - ms / 1000));
			if (ms >= amount * 1000) return finish();
		}
		liveWpm = scoreNow(ms).wpm;
	}

	// Starting again because the member asked: also put the cursor back in the text box
	async function again(): Promise<void> {
		restart();
		await nextTick();
		box?.focus();
	}

	// The wrong place for the cursor is anywhere but the end, so keep it there
	function keepAtEnd(): void {
		box?.setSelectionRange(typed.length, typed.length);
	}

	function boxKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			// In full screen without browser support, Esc leaves it instead (handled by the window)
			if (!(focus.on && !fullscreen.supported)) void again();
		} else if (event.key === 'Enter') {
			// Enter is a letter in a poem or in code (the end of a line). Anywhere else it does nothing
			// while typing, and starts again on the results screen.
			if (result || (mode !== 'poem' && mode !== 'code')) event.preventDefault();
			if (result) void again();
		} else if (event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End') {
			event.preventDefault();
		}
	}

	// Any letter pressed on the page goes to the text box, so there is no need to click first
	function windowKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && focus.on && !fullscreen.supported) focus.on = false;
		else if (event.key === 'Escape' && result) void again();
		if (!playable || result || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.key.length !== 1 || !box || document.activeElement === box) return;
		const tag = (event.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
		// Space on a button presses it, so leave that alone (letters are fine)
		if (tag === 'BUTTON' && event.key === ' ') return;
		box.focus();
	}

	// Keep the line being typed in view: the text shows three lines and scrolls as you go
	$effect(() => {
		void typed;
		const here = stage?.querySelector<HTMLElement>('[data-here]');
		if (here && stage) stage.scrollTop = Math.max(0, here.offsetTop - here.offsetHeight * 1.2);
	});

	// In browser full screen the tool takes the whole window. Where the browser can't do full
	// screen, the button only hides the header and footer, and Esc brings them back.
	$effect(() => {
		if (fullscreen.supported) focus.on = fullscreen.on;
	});
	onMount(() => {
		help.init();
		fullscreen.init();
		// Focus mode and help text belong to this tool: leave them when the tool goes away
		return () => {
			focus.on = false;
			help.text = '';
		};
	});

	// The look of a group of choices (a rounded strip) and of one choice in it
	const groupClass = 'flex items-center gap-0.5 rounded-lg border border-muted/30 p-0.5';
	function choiceClass(on: boolean): string {
		return `rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
			on ? 'bg-accent/20 font-semibold text-accent' : 'text-muted hover:text-fg'
		}`;
	}
</script>

<svelte:window onkeydown={windowKeydown} />

<Tooltip.Provider delayDuration={400}>
	<div
		class="flex flex-col border border-muted/30 bg-bg {focus.on
			? 'fixed inset-0 z-30'
			: 'rounded md:h-[max(32rem,calc(100dvh-14rem))]'}"
	>
		<!-- Toolbar: the test settings on the left, full screen and help on the right -->
		<div class="flex min-h-12 flex-wrap items-center gap-2 border-b border-muted/30 px-2 py-1">
			<div role="group" aria-label="Extras" class="flex items-center gap-0.5">
				<ToolButton
					label="Punctuation"
					help={fixedText ? TYPING_HELP.fixedText : TYPING_HELP.punctuation}
					active={punctuation && !fixedText}
					disabled={fixedText}
					side="bottom"
					onclick={() => (punctuation = !punctuation)}
				>
					<AtSignIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Numbers"
					help={fixedText ? TYPING_HELP.fixedText : TYPING_HELP.numbers}
					active={numbers && !fixedText}
					disabled={fixedText}
					side="bottom"
					onclick={() => (numbers = !numbers)}
				>
					<HashIcon class="size-5" />
				</ToolButton>
				{#if mode === 'time'}
					<ToolButton
						label={source === 'quotes' ? 'Text: quotes' : 'Text: random words'}
						help={source === 'quotes' ? TYPING_HELP.sourceQuotes : TYPING_HELP.sourceWords}
						active={source === 'quotes'}
						side="bottom"
						onclick={() => (source = source === 'quotes' ? 'words' : 'quotes')}
					>
						{#if source === 'quotes'}
							<QuoteIcon class="size-5" />
						{:else}
							<TypeIcon class="size-5" />
						{/if}
					</ToolButton>
				{/if}
			</div>

			<div role="group" aria-label="Kind of test" class={groupClass}>
				{#each MODES as item (item.id)}
					<button
						type="button"
						aria-pressed={mode === item.id}
						class={choiceClass(mode === item.id)}
						onclick={() => pickMode(item.id)}
						{...helpAttrs(TYPING_HELP[item.id])}
					>
						{item.label}
					</button>
				{/each}
			</div>

			{#if modeInfo.choices.length > 0}
				<div
					role="group"
					aria-label={mode === 'time' ? 'Seconds' : 'Length of the quote'}
					class={groupClass}
				>
					{#each modeInfo.choices as choice (choice.value)}
						<button
							type="button"
							aria-pressed={amount === choice.value}
							class={choiceClass(amount === choice.value)}
							onclick={() => (amount = choice.value)}
							{...helpAttrs(mode === 'time' ? TYPING_HELP.seconds : TYPING_HELP.quoteLength)}
						>
							{choice.label}
						</button>
					{/each}
				</div>
			{/if}

			{#if mode === 'poem'}
				<label class="flex items-center" {...helpAttrs(TYPING_HELP.poemPick)}>
					<span class="sr-only">Poem</span>
					<select
						bind:value={poemPick}
						class="max-w-48 rounded border border-muted/50 bg-bg px-2 py-1.5 text-sm"
					>
						<option value="">Any poem</option>
						{#each poemChoices as item (item.id)}
							<option value={item.id}>{item.title}</option>
						{/each}
					</select>
				</label>
			{:else if mode === 'code'}
				<label class="flex items-center" {...helpAttrs(TYPING_HELP.codePick)}>
					<span class="sr-only">Kind of code</span>
					<select
						bind:value={codePick}
						class="rounded border border-muted/50 bg-bg px-2 py-1.5 text-sm"
					>
						<option value="">Any code</option>
						{#each codeKinds as item (item)}
							<option value={item}>{item}</option>
						{/each}
					</select>
				</label>
			{/if}

			<label class="flex items-center gap-1.5" {...helpAttrs(TYPING_HELP.language)}>
				<GlobeIcon class="size-5 text-muted" aria-hidden="true" />
				<span class="sr-only">Language</span>
				<select
					bind:value={language}
					disabled={mode === 'code'}
					class="rounded border border-muted/50 bg-bg px-2 py-1.5 text-sm disabled:opacity-40"
				>
					{#each LANGUAGES as item (item.id)}
						<option value={item.id}>{item.name}</option>
					{/each}
				</select>
			</label>

			<!-- Choose texts: switch categories and poems on and off. A dot shows when something is off. -->
			<span class="relative inline-flex">
				<ToolButton
					label="Choose texts"
					help={TYPING_HELP.chooseTexts}
					active={panelOpen}
					side="bottom"
					onclick={() => (panelOpen = true)}
				>
					<ListChecksIcon class="size-5" />
				</ToolButton>
				{#if somethingOff}
					<span
						class="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-full bg-accent"
						aria-hidden="true"
					></span>
				{/if}
			</span>

			<span class="ml-auto flex items-center gap-1">
				<ToolButton
					label="Start again"
					shortcut="Esc"
					help={TYPING_HELP.restart}
					side="bottom"
					onclick={() => void again()}
				>
					<RotateCcwIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label={focus.on ? 'Leave full screen' : 'Full screen'}
					help={TYPING_HELP.fullscreen}
					active={focus.on}
					side="bottom"
					onclick={() => (fullscreen.supported ? fullscreen.toggle() : focus.toggle())}
				>
					{#if focus.on}
						<ShrinkIcon class="size-5" />
					{:else}
						<ExpandIcon class="size-5" />
					{/if}
				</ToolButton>
				<ToolButton
					label="Help"
					help={TYPING_HELP.help}
					active={help.on}
					side="bottom"
					onclick={() => help.setOn(!help.on)}
				>
					<CircleHelpIcon class="size-5" />
				</ToolButton>
			</span>
		</div>

		<!-- The text area: the counters, the text with its marks, and the invisible box on top -->
		<div class="flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-4 md:p-8">
			<div class="my-auto flex w-full flex-col items-center gap-4">
				{#if result}
					{@render results(result)}
				{:else if playable}
					<div class="w-full {mode === 'poem' || mode === 'code' ? 'max-w-5xl' : 'max-w-3xl'}">
						<div
							class="mb-2 flex h-8 items-center justify-between font-heading text-xl font-semibold text-accent"
							aria-hidden="true"
						>
							<span>
								{mode === 'time' ? secondsLeft : `${typed.length}/${target.length}`}
							</span>
							<span>{startedAt !== null && !result ? `${liveWpm} wpm` : ''}</span>
						</div>

						<div class="relative">
							<p id="typing-text" class="sr-only" lang={language}>{target}</p>
							<div
								bind:this={stage}
								lang={language}
								aria-hidden="true"
								class="overflow-hidden font-heading wrap-break-word {mode === 'poem' ||
								mode === 'code'
									? 'h-[60dvh] text-xl leading-9 md:text-2xl md:leading-10'
									: 'h-30 text-xl leading-10 md:h-42 md:text-3xl md:leading-14'} {focused || result
									? ''
									: 'opacity-60'}"
							>
								{#each [...target] as letter, i (i)}
									<span
										data-here={i === typed.length ? '' : undefined}
										class="relative {i >= typed.length
											? 'text-muted'
											: typed[i] === letter
												? 'text-fg'
												: 'text-red-600 underline decoration-wavy underline-offset-4 dark:text-red-400'} {i ===
											typed.length &&
										!result &&
										focused
											? 'before:absolute before:inset-y-1 before:-left-px before:w-0.5 before:bg-accent'
											: ''}"
									>
										{letter === '\n'
											? '⏎'
											: letter === ' ' && mode === 'code'
												? '\u00a0'
												: letter}{#if letter === '\n'}<br />{/if}
									</span>
								{/each}
							</div>
							<!-- The box that takes the typing. It covers the text, so a click anywhere starts. -->
							<textarea
								bind:this={box}
								lang={language}
								aria-label="Type the text here"
								aria-describedby="typing-text"
								autocomplete="off"
								autocapitalize="off"
								autocorrect="off"
								spellcheck="false"
								readonly={result !== null}
								class="absolute inset-0 size-full cursor-text resize-none opacity-0"
								oninput={sync}
								onkeydown={boxKeydown}
								onselect={keepAtEnd}
								onclick={keepAtEnd}
								onpaste={(event) => event.preventDefault()}
								oncompositionstart={() => (composing = true)}
								oncompositionend={() => {
									composing = false;
									sync();
								}}
								onfocus={() => (focused = true)}
								onblur={() => (focused = false)}></textarea>
						</div>

						{#if mode !== 'time' && current && (current.title || current.source)}
							<p class="mt-2 text-sm text-muted">
								{current.title}{current.title && current.source ? ' · ' : ''}{current.source
									? `Source: ${current.source}`
									: ''}
							</p>
						{/if}
						{#if mode === 'poem' || mode === 'code'}
							<p class="mt-1 text-sm text-muted">
								Press Enter at the end of each line.{mode === 'code'
									? ' The spaces at the start of a line are put in for you.'
									: ''}
							</p>
						{/if}
						{#if !focused && !result}
							<p class="mt-2 text-center text-sm text-muted">
								Click the text or press a key to start.
							</p>
						{/if}
					</div>
				{:else}
					<p class="text-muted">
						{#if mode === 'poem'}
							There are no poems in {languageInfo.name} yet.
						{:else if mode === 'code'}
							There is no code to type yet.
						{:else}
							There are no quotes in {languageInfo.name} yet. Try another language, or random words.
						{/if}
						{#if somethingOff}Some texts are switched off: use Choose texts.{/if}
					</p>
				{/if}
				{#if !result}
					<p class="text-sm text-muted">{languageInfo.keyboard}</p>
				{/if}
			</div>
		</div>

		<!-- The bar along the bottom: help, or a hint -->
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-muted/30 px-2 py-1">
			<p
				class="min-w-48 flex-1 text-sm {help.on ? 'font-semibold' : 'text-muted'}"
				aria-live="polite"
			>
				{#if help.on}
					{help.text || 'Help is on. Point at anything to see what it does.'}
				{:else}
					Nothing is saved unless you press Save at the end.
				{/if}
			</p>
		</div>
	</div>
</Tooltip.Provider>

<!-- Choose texts: the panel that switches categories, poems and kinds of code on and off -->
<Sheet.Root bind:open={panelOpen}>
	<Sheet.Content side="right" class="gap-0 overflow-y-auto p-5 data-[side=right]:sm:max-w-md">
		<Sheet.Header class="p-0 pb-4">
			<Sheet.Title class="text-xl font-bold">Choose texts</Sheet.Title>
			<Sheet.Description>
				Tick what you want to type. Your choice is kept in this browser. The last one ticked in a
				group stays on, so there is always something to type.
			</Sheet.Description>
		</Sheet.Header>
		{#each groups as group (group.kind)}
			<section class="mb-5" aria-labelledby="group-{group.kind}">
				<div class="mb-2 flex items-center justify-between">
					<h3 id="group-{group.kind}" class="font-heading text-lg font-semibold">{group.name}</h3>
					<button
						type="button"
						class="text-sm underline"
						onclick={() =>
							setOff(off.filter((item) => !group.things.some(([key]) => key === item)))}
					>
						Tick all
					</button>
				</div>
				{#if group.things.length === 0}
					<p class="text-sm text-muted">
						{group.kind === 'code'
							? 'No code yet.'
							: `No ${group.name.toLowerCase()} in ${languageInfo.name} yet.`}
					</p>
				{:else}
					<ul class="space-y-1">
						{#each group.things as [key, thing] (key)}
							<li>
								<label class="flex items-center gap-2 py-1">
									<input
										type="checkbox"
										class="size-4"
										checked={!off.includes(key)}
										onchange={() => toggleText(key, group.kind)}
									/>
									<span>{thing.label}</span>
									{#if group.kind !== 'poem'}
										<span class="text-sm text-muted">({thing.count})</span>
									{/if}
								</label>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/each}
	</Sheet.Content>
</Sheet.Root>

{#snippet results(done: NonNullable<typeof result>)}
	<div class="w-full max-w-4xl">
		<p role="status" class="sr-only">
			Finished. {done.score.wpm} words per minute, {done.score.accuracy} per cent accuracy.
		</p>
		<div class="grid gap-4 md:grid-cols-[11rem_1fr] md:gap-8">
			<div class="flex gap-8 font-heading md:block">
				<p>
					<span class="block text-xl text-muted">wpm</span>
					<span class="text-6xl leading-none font-bold text-accent md:text-7xl">
						{done.score.wpm}
					</span>
				</p>
				<p class="md:mt-6">
					<span class="block text-xl text-muted">acc</span>
					<span class="text-6xl leading-none font-bold text-accent md:text-7xl">
						{done.score.accuracy}%
					</span>
				</p>
			</div>
			<div class="min-w-0">
				{#if done.samples.length >= 2}
					<TypingChart samples={done.samples} />
				{:else}
					<p class="py-8 text-center text-muted">Too short for a chart. Try a longer test.</p>
				{/if}
			</div>
		</div>

		<dl class="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3 text-center">
			{@render stat('test', done.label)}
			{@render stat('raw', String(done.score.raw))}
			{@render stat('characters (right / wrong)', `${done.score.correct}/${done.score.incorrect}`)}
			{@render stat('consistency', done.consistency === null ? '–' : `${done.consistency}%`)}
			{@render stat('time', `${done.seconds.toFixed(done.seconds < 10 ? 1 : 0)}s`)}
		</dl>

		{#if saveError}
			<p class="mt-4 text-center font-semibold" role="alert">{saveError}</p>
		{/if}
		{#if saved}
			<div class="mt-4 text-center" role="status">
				<p class="font-semibold">
					Saved: {saved.wpm} words per minute, {saved.accuracy}% of key presses right.
					<a href={resolve('/(member)/typing/stats')} class="underline">See your stats</a>.
				</p>
				{#if saved.unlocked.length > 0}
					<p class="mt-1 font-semibold">
						New {saved.unlocked.length === 1 ? 'achievement' : 'achievements'}:
						{saved.unlocked.map((item) => item.title).join(', ')}
						(<a href={resolve('/(member)/mise/achievements')} class="underline">see them</a>)
					</p>
				{/if}
			</div>
		{:else}
			<p class="mt-4 text-center text-sm text-muted">
				Save to add this to your stats and earn achievements. If you don't, it is forgotten.
			</p>
		{/if}

		<div class="mt-3 flex flex-wrap justify-center gap-3">
			<button
				type="button"
				bind:this={againButton}
				class="rounded bg-accent px-4 py-2 font-semibold text-bg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
				onclick={() => void again()}
				{...helpAttrs(TYPING_HELP.again)}
			>
				Try again
			</button>
			{#if !saved}
				<!-- The page isn't reloaded after saving, so the layout's own checks don't run again -->
				<form
					method="POST"
					action="?/save"
					use:enhance={() => {
						saving = true;
						return async ({ update }) => {
							await update({ reset: false, invalidateAll: false });
							saving = false;
						};
					}}
				>
					<input type="hidden" name="session" value={done.payload} />
					<button
						type="submit"
						disabled={saving}
						class="rounded border border-muted/50 px-4 py-2 font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
						{...helpAttrs(TYPING_HELP.save)}
					>
						{saving ? 'Saving…' : 'Save this session'}
					</button>
				</form>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet stat(name: string, value: string)}
	<div>
		<dt class="text-sm text-muted">{name}</dt>
		<dd class="font-heading text-2xl font-semibold text-accent">{value}</dd>
	</div>
{/snippet}
