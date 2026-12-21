<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The Python tool: a code box, a Run button, and what the program prints beside it. It fills the
	// screen like the web page tool: a toolbar along the top, then the code and the output side by
	// side (or stacked, or the output alone). The owner can save. Anyone else who can see the project
	// gets the same screen read-only: they can still run it. Nothing runs until Run is pressed.
	//
	// When the program asks a question with input(), it stops, a box for the answer appears under
	// what it printed, and the program runs again from the top with the answers so far. The output
	// already on the screen is not drawn twice (see python.ts, "replay").
	import { beforeNavigate } from '$app/navigation';
	import { onMount, tick } from 'svelte';
	import CodeEditor from '#lib/components/CodeEditor.svelte';
	import PythonFrame from '#lib/components/PythonFrame.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import ToolButton from '#lib/components/ToolButton.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { focus } from '#lib/focus.svelte.ts';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';
	import { PYTHON_HELP } from '#lib/pixel-help.ts';
	import {
		describeError,
		MAX_ANSWER_LENGTH,
		MAX_ANSWERS,
		RUN_SECONDS,
		tooBig,
		type PyMessage,
		type PythonData
	} from '#lib/python.ts';
	import { tidyOutput, wordProblem, type PythonChallenge } from '#lib/python-challenges.ts';
	import { currentTheme } from '#lib/theme.ts';

	// `standalone` is for a page that is not a saved project (the Python challenges page): there is
	// no Save button and no "unsaved changes" warning. `layout` is how the code and the output start
	// out. The page around can call `setCode`, `getCode` and `check` (see below).
	let {
		initial,
		readonly,
		standalone = false,
		layout: startLayout = 'side'
	}: {
		initial: PythonData;
		readonly: boolean;
		standalone?: boolean;
		layout?: 'side' | 'stacked' | 'output';
	} = $props();

	// What is in the code box now, and what was last saved (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let current = $state<PythonData>({ ...initial });
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));
	let serialized = $derived(JSON.stringify(current));
	let dirty = $derived(!readonly && !standalone && serialized !== saved);

	// Day or night, for the editor colours
	let dark = $state(false);
	onMount(() => {
		fullscreen.init();
		const update = () => (dark = currentTheme() === 'night');
		update();
		const watcher = new MutationObserver(update);
		watcher.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme']
		});
		const query = window.matchMedia('(prefers-color-scheme: dark)');
		query.addEventListener('change', update);
		return () => {
			watcher.disconnect();
			query.removeEventListener('change', update);
			clearTimeout(timer);
			// Focus mode belongs to this tool: leave it when the tool goes away
			focus.on = false;
		};
	});

	// ---- layout ----
	// svelte-ignore state_referenced_locally
	let layout = $state<'side' | 'stacked' | 'output'>(startLayout);

	// In browser full screen the tool takes the whole window. Where the browser can't do full screen,
	// the button only hides the header and footer, and Esc brings them back.
	$effect(() => {
		if (fullscreen.supported) focus.on = fullscreen.on;
	});
	function keydown(event: KeyboardEvent): void {
		// Ctrl+S saves from anywhere on the page (inside the code box it has already been done)
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			const done = event.defaultPrevented;
			event.preventDefault();
			if (!done) save();
			return;
		}
		if (event.key === 'Escape' && focus.on && !fullscreen.supported) focus.on = false;
	}

	// ---- running ----
	// idle: not run yet. starting: Python is loading (the first time) or about to start.
	// running: the program is working. waiting: it asked a question. done: it ended.
	type Status = 'idle' | 'starting' | 'running' | 'waiting' | 'done' | 'checking';
	let status = $state<Status>('idle');
	// What the program printed, in pieces (errors printed with print(file=sys.stderr) are marked)
	let output = $state<{ text: string; err: boolean }[]>([]);
	// The error that ended the program, in words, and anything else to say (stopped, too long...)
	let problem = $state('');
	let notice = $state('');
	// The answers to input() so far, how many letters of output are on the screen, the number the
	// random numbers start from, and the program as it was when Run was pressed
	let answers: string[] = [];
	let shown = 0;
	let seed = 0;
	let ranCode = '';
	let answer = $state('');
	let frame = $state<{
		run: (job: {
			code: string;
			inputs: string[];
			skip: number;
			seed: number;
			quiet?: boolean;
		}) => void;
		stop: () => void;
	}>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let outputBox = $state<HTMLDivElement>();
	let editor = $state<{ setDoc: (text: string) => void }>();
	let answerBox = $state<HTMLInputElement>();

	function go(): void {
		frame?.run({ code: ranCode, inputs: answers, skip: shown, seed });
	}

	function run(): void {
		clearTimeout(timer);
		output = [];
		problem = '';
		notice = '';
		answers = [];
		answer = '';
		shown = 0;
		// A new number each Run, so a dice program rolls different numbers. It stays the same while
		// the program is run again for each answer, so the output matches the second time.
		seed = Math.floor(Math.random() * 2 ** 31);
		ranCode = current.code;
		if (tooBig(current)) {
			notice = 'This is too big to run (the most is 256 KB).';
			status = 'done';
			return;
		}
		status = 'starting';
		go();
	}

	function stop(): void {
		clearTimeout(timer);
		const was = status;
		frame?.stop();
		status = 'done';
		if (was !== 'idle' && was !== 'done') notice = 'Stopped.';
	}

	// The program may work for a limited time. The clock stops while it waits for an answer.
	function startClock(): void {
		clearTimeout(timer);
		timer = setTimeout(() => {
			frame?.stop();
			status = 'done';
			notice = `Your program ran for more than ${RUN_SECONDS} seconds, so it was stopped. Does a loop never end?`;
		}, RUN_SECONDS * 1000);
	}

	function receive(message: PyMessage): void {
		// While a challenge is being checked, the messages go to the check and are not shown
		if (collector) {
			collector(message);
			return;
		}
		switch (message.type) {
			case 'running':
				status = 'running';
				startClock();
				break;
			case 'out': {
				const last = output.at(-1);
				if (last && last.err === message.err) last.text += message.text;
				else output.push({ text: message.text, err: message.err });
				shown += message.text.length;
				break;
			}
			case 'need-input':
				clearTimeout(timer);
				status = 'waiting';
				void tick().then(() => answerBox?.focus());
				break;
			case 'error':
				problem = describeError(message.name, message.message, message.line);
				break;
			case 'done':
				clearTimeout(timer);
				status = 'done';
				break;
			case 'flood':
				clearTimeout(timer);
				frame?.stop();
				status = 'done';
				notice = 'Your program printed too much, so it was stopped.';
				break;
			case 'failed':
				clearTimeout(timer);
				frame?.stop();
				status = 'done';
				notice = `Python could not start. ${message.message} Try reloading the page.`;
				break;
		}
	}

	// The answer to the question the program asked: run the program again with it
	function sendAnswer(event: SubmitEvent): void {
		event.preventDefault();
		if (status !== 'waiting') return;
		if (answers.length >= MAX_ANSWERS) {
			notice = `That is the most answers one run can take (${MAX_ANSWERS}).`;
			stop();
			return;
		}
		answers = [...answers, answer.slice(0, MAX_ANSWER_LENGTH)];
		answer = '';
		status = 'running';
		go();
	}

	// Keep the newest output in view
	$effect(() => {
		void [output.length, output.at(-1)?.text, problem, notice, status];
		void tick().then(() => outputBox?.scrollTo({ top: outputBox.scrollHeight }));
	});

	// ---- the page around: set the code, read the code, check a challenge ----
	export function setCode(text: string): void {
		current.code = text;
		editor?.setDoc(text);
	}
	export function getCode(): string {
		return current.code;
	}

	// While a check runs, every message from the frame comes here and not to the screen
	let collector: ((message: PyMessage) => void) | undefined;
	// How long one test may take, and how long to wait for Python to load the first time
	const TEST_SECONDS = 10;
	const LOAD_SECONDS = 90;

	type TestRun = {
		kind: 'done' | 'error' | 'need-input' | 'flood' | 'failed' | 'timeout';
		text: string;
		message?: string;
	};

	// Runs the program once with these answers, "quietly" (see python-runner.ts), and gives back what
	// it printed and how it ended
	function runOnce(code: string, inputs: string[]): Promise<TestRun> {
		return new Promise((resolve) => {
			let text = '';
			let problemText: string | undefined;
			let clock = setTimeout(() => finish({ kind: 'timeout', text }, true), LOAD_SECONDS * 1000);
			function finish(result: TestRun, kill = false): void {
				clearTimeout(clock);
				collector = undefined;
				if (kill) frame?.stop();
				resolve(result);
			}
			collector = (message) => {
				if (message.type === 'running') {
					clearTimeout(clock);
					clock = setTimeout(() => finish({ kind: 'timeout', text }, true), TEST_SECONDS * 1000);
				} else if (message.type === 'out') {
					if (!message.err) text += message.text;
				} else if (message.type === 'error') {
					problemText = describeError(message.name, message.message, message.line);
				} else if (message.type === 'done') {
					finish(
						problemText === undefined
							? { kind: 'done', text }
							: { kind: 'error', text, message: problemText }
					);
				} else if (message.type === 'need-input') finish({ kind: 'need-input', text });
				else if (message.type === 'flood') finish({ kind: 'flood', text }, true);
				else if (message.type === 'failed')
					finish({ kind: 'failed', text, message: message.message }, true);
			};
			frame?.run({ code, inputs, skip: 0, seed: 1, quiet: true });
		});
	}

	const shorten = (text: string): string => {
		const shown = text === '' ? '(nothing)' : text;
		return shown.length > 500 ? shown.slice(0, 500) + '…' : shown;
	};

	// Checks the program in the box against a challenge: its words first, then each test. Gives back
	// { ok: true }, or { ok: false, message } saying what to fix.
	export async function check(
		challenge: PythonChallenge
	): Promise<{ ok: true } | { ok: false; message: string }> {
		const code = current.code;
		const words = wordProblem(code, challenge);
		if (words) return { ok: false, message: words };
		if (tooBig({ code })) return { ok: false, message: 'This is too big to check.' };
		// End any program that is running now, then run the tests
		if (status === 'running' || status === 'waiting') stop();
		clearTimeout(timer);
		output = [];
		problem = '';
		notice = '';
		status = 'checking';
		try {
			for (const test of challenge.tests) {
				const result = await runOnce(code, test.inputs);
				if (result.kind === 'error') return { ok: false, message: result.message ?? 'An error.' };
				if (result.kind === 'timeout')
					return { ok: false, message: 'Your program took too long. Does a loop never end?' };
				if (result.kind === 'flood')
					return { ok: false, message: 'Your program printed far too much.' };
				if (result.kind === 'failed')
					return { ok: false, message: `Python could not start. ${result.message ?? ''}` };
				if (result.kind === 'need-input')
					return {
						ok: false,
						message: 'Your program asked more questions than this challenge gives it answers for.'
					};
				if (tidyOutput(result.text) !== tidyOutput(test.output)) {
					const answers =
						test.inputs.length === 0
							? 'It'
							: `When the answers are ${test.inputs.map((answer) => `"${answer}"`).join(', ')}, it`;
					return {
						ok: false,
						message: `${answers} should print:\n${shorten(test.output)}\n\nbut yours printed:\n${shorten(tidyOutput(result.text))}`
					};
				}
			}
			return { ok: true };
		} finally {
			status = 'idle';
		}
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();

	function save(): void {
		if (!readonly && !standalone) saver?.save();
	}

	// Leaving with unsaved changes asks first, both for links inside the site and for closing the tab
	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});

	const buttonClass =
		'rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary';
</script>

<svelte:window
	onkeydown={keydown}
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (dirty) event.preventDefault();
	}}
/>

<PythonFrame bind:this={frame} onmessage={receive} />

<Tooltip.Provider delayDuration={400}>
	<div
		class="flex flex-col border border-muted-foreground/30 bg-background {focus.on
			? 'fixed inset-0 z-30'
			: standalone
				? 'rounded md:h-[max(32rem,calc(100dvh-21rem))]'
				: 'rounded md:h-[max(32rem,calc(100dvh-14rem))]'}"
	>
		<!-- Toolbar: Run, Stop, layout, full screen, Save -->
		<div
			class="flex min-h-12 flex-wrap items-center gap-2 border-b border-muted-foreground/30 px-2 py-1"
		>
			<span class="flex items-center gap-2">
				<button type="button" class={buttonClass} disabled={status === 'checking'} onclick={run}>
					Run
				</button>
				<button
					type="button"
					class={quietButtonClass}
					disabled={status === 'idle' || status === 'done' || status === 'checking'}
					onclick={stop}
				>
					Stop
				</button>
			</span>
			<span class="ml-auto flex flex-wrap items-center gap-1">
				<ToolButton
					label="Side by side"
					help={PYTHON_HELP.sideBySide}
					active={layout === 'side'}
					side="bottom"
					onclick={() => (layout = 'side')}
				>
					<SetIcon name="columns-2" class="size-5" />
				</ToolButton>
				<ToolButton
					label="Stacked"
					help={PYTHON_HELP.stacked}
					active={layout === 'stacked'}
					side="bottom"
					onclick={() => (layout = 'stacked')}
				>
					<SetIcon name="rows-2" class="size-5" />
				</ToolButton>
				<ToolButton
					label="Output only"
					help={PYTHON_HELP.outputOnly}
					active={layout === 'output'}
					side="bottom"
					onclick={() => (layout = 'output')}
				>
					<SetIcon name="monitor-play" class="size-5" />
				</ToolButton>
				<ToolButton
					label={focus.on ? 'Leave full screen' : 'Full screen'}
					help={PYTHON_HELP.fullscreen}
					active={focus.on}
					side="bottom"
					onclick={() => (fullscreen.supported ? fullscreen.toggle() : focus.toggle())}
				>
					{#if focus.on}
						<SetIcon name="shrink" class="size-5" />
					{:else}
						<SetIcon name="expand" class="size-5" />
					{/if}
				</ToolButton>
				<span class="mx-1 flex items-center gap-2">
					{#if readonly}
						<span class="text-muted-foreground">Read only</span>
					{:else if !standalone}
						<SaveButton
							bind:this={saver}
							value={serialized}
							{dirty}
							onsaved={(value: string) => {
								saved = value;
							}}
						/>
					{/if}
				</span>
			</span>
		</div>

		<!-- The code and the output. On a small screen they stack, each with a set height. -->
		<div class="flex min-h-0 flex-1 flex-col {layout === 'side' ? 'md:flex-row' : ''}">
			<section
				aria-label="Code"
				class="min-h-0 min-w-0 {layout === 'output' ? 'hidden' : 'h-80 md:h-auto md:flex-1'}"
			>
				<CodeEditor
					bind:this={editor}
					value={initial.code}
					language="python"
					{readonly}
					{dark}
					onchange={(text: string) => {
						current.code = text;
					}}
					onrun={run}
					onsave={save}
					class="h-full rounded-none border-0"
				/>
			</section>

			<section
				aria-label="Output"
				class="flex min-h-72 min-w-0 flex-col border-muted-foreground/30 md:min-h-0 md:flex-1 {layout ===
				'output'
					? ''
					: layout === 'side'
						? 'border-t md:border-t-0 md:border-l'
						: 'border-t'}"
			>
				<div
					bind:this={outputBox}
					role="log"
					aria-label="What your program prints"
					aria-live="polite"
					class="min-h-0 flex-1 overflow-auto p-3 font-mono text-sm"
				>
					{#if status === 'idle'}
						<p class="font-sans text-muted-foreground">
							Press Run to start your program. What it prints appears here.
						</p>
					{/if}
					{#if status === 'checking'}
						<p class="font-sans text-muted-foreground">Checking your program…</p>
					{/if}
					{#if status === 'starting'}
						<p class="font-sans text-muted-foreground">
							Getting Python ready… The first time this takes a few seconds.
						</p>
					{/if}
					<pre
						class="font-[inherit] break-words whitespace-pre-wrap">{#each output as piece, index (index)}<span
								class={piece.err ? 'text-destructive' : ''}>{piece.text}</span
							>{/each}</pre>
					{#if status === 'waiting'}
						<form onsubmit={sendAnswer} class="mt-1 flex items-center gap-2">
							<label for="python-answer" class="sr-only">Your answer</label>
							<input
								id="python-answer"
								bind:this={answerBox}
								bind:value={answer}
								maxlength={MAX_ANSWER_LENGTH}
								autocomplete="off"
								autocapitalize="off"
								spellcheck="false"
								placeholder="Type your answer, then press Enter"
								class="min-w-0 flex-1 rounded border border-primary bg-background px-2 py-1"
							/>
							<button type="submit" class={buttonClass}>Send</button>
						</form>
					{/if}
					{#if problem}
						<p role="alert" class="mt-2 font-semibold whitespace-pre-wrap text-destructive">
							{problem}
						</p>
					{/if}
					{#if notice}
						<p class="mt-2 font-sans font-semibold">{notice}</p>
					{/if}
					{#if status === 'done' && !problem && !notice}
						<p class="mt-2 font-sans text-muted-foreground">The program finished.</p>
					{/if}
				</div>
			</section>
		</div>

		<p class="border-t border-muted-foreground/30 px-3 py-1 text-sm text-muted-foreground">
			Run: Ctrl+Enter{readonly || standalone ? '' : ' · Save: Ctrl+S'}. Nothing runs until you press
			Run. Your program can print and ask questions, and it can't reach the internet.
		</p>
	</div>
</Tooltip.Provider>
