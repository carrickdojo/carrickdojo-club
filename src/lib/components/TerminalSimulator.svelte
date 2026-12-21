<script lang="ts">
	// A pretend Linux terminal. All the work is done by the engine in `#lib/terminal-simulator`,
	// which runs only in the browser and never touches the real computer. This file is the screen:
	// the scrollback, the prompt and the keys (Enter, Up and Down, Tab, Ctrl+L, Ctrl+C).
	import { createTerminal, WELCOME_LINES } from '#lib/terminal-simulator/index.ts';
	import type { EditRequest, OutputLine, TerminalState } from '#lib/terminal-simulator/index.ts';
	import type { Component } from 'svelte';
	import { tick } from 'svelte';

	// `onrun` is told the state after every command and every saved file (the challenges use it)
	let { class: className = '', onrun }: { class?: string; onrun?: (state: TerminalState) => void } =
		$props();

	const terminal = createTerminal();

	let lines = $state<OutputLine[]>(WELCOME_LINES.map((text) => ({ text })));
	let prompt = $state(terminal.prompt());
	let typed = $state('');
	// Where Up and Down are in the history. -1 means a new line is being typed.
	let position = -1;
	let draft = '';
	let screen: HTMLElement | undefined = $state();
	let field: HTMLInputElement | undefined = $state();

	// The editor (`nano`) is loaded only when someone first opens it, so the terminal stays light
	type EditorProps = {
		request: EditRequest;
		onsave: (content: string) => string | null;
		onexit: () => void;
	};
	let Editor = $state.raw<Component<EditorProps>>();
	let editing = $state<EditRequest | null>(null);

	async function openEditor(request: EditRequest) {
		Editor ??= (await import('./TerminalEditor.svelte')).default;
		editing = request;
	}

	// Saves for the editor, then lets the challenges look at the files
	function save(content: string): string | null {
		const problem = terminal.saveFile(editing?.path ?? '', content);
		onrun?.(terminal.getState());
		return problem;
	}

	async function closeEditor() {
		editing = null;
		await tick();
		field?.focus();
	}

	function scrollDown() {
		// Wait for the new lines to be drawn, then show the end
		queueMicrotask(() => {
			if (screen) screen.scrollTop = screen.scrollHeight;
		});
	}

	function submit() {
		const line = typed;
		const shown: OutputLine[] = [{ text: `${prompt}${line}` }];
		const result = terminal.run(line);
		if (result.clear) lines = [];
		lines = [...lines, ...(result.clear ? [] : shown), ...result.lines];
		prompt = result.prompt;
		if (result.edit) void openEditor(result.edit);
		onrun?.(terminal.getState());
		typed = '';
		position = -1;
		scrollDown();
	}

	function step(direction: 1 | -1) {
		const history = terminal.history();
		if (history.length === 0) return;
		if (position === -1) {
			if (direction === 1) return;
			draft = typed;
			position = history.length - 1;
		} else {
			position += direction === -1 ? -1 : 1;
			if (position < 0) position = 0;
			if (position >= history.length) {
				position = -1;
				typed = draft;
				return;
			}
		}
		typed = history[position] ?? '';
	}

	function complete() {
		const result = terminal.complete(typed);
		if (result.options.length > 1) {
			lines = [...lines, { text: `${prompt}${typed}` }, { text: result.options.join('  ') }];
			scrollDown();
		}
		typed = result.line;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			submit();
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			step(-1);
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			step(1);
		} else if (event.key === 'Tab') {
			// Tab is for completing, as in a real terminal
			event.preventDefault();
			complete();
		} else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
			event.preventDefault();
			lines = [];
		} else if (event.ctrlKey && event.key.toLowerCase() === 'c') {
			event.preventDefault();
			lines = [...lines, { text: `${prompt}${typed}^C` }];
			typed = '';
			position = -1;
			scrollDown();
		}
	}
</script>

<div
	class="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 text-slate-100 shadow-lg {className}"
>
	<div class="flex items-center gap-2 border-b border-slate-700 bg-slate-900 px-3 py-2 text-xs">
		<span class="h-3 w-3 rounded-full bg-red-400" aria-hidden="true"></span>
		<span class="h-3 w-3 rounded-full bg-yellow-300" aria-hidden="true"></span>
		<span class="h-3 w-3 rounded-full bg-green-400" aria-hidden="true"></span>
		<span class="ml-2 text-slate-300">🖥️ Terminal simulator</span>
	</div>
	{#if Editor && editing}
		<Editor request={editing} onsave={save} onexit={closeEditor} />
	{/if}
	<div
		hidden={editing !== null}
		bind:this={screen}
		class="h-96 overflow-y-auto p-3 font-mono text-sm leading-relaxed"
		role="log"
		aria-live="polite"
		aria-label="Terminal output"
	>
		{#each lines as line, index (index)}
			<div class="break-words whitespace-pre-wrap {line.error ? 'text-red-300' : ''}">
				{line.text || '\u00a0'}
			</div>
		{/each}
		<label class="flex">
			<span class="shrink-0 whitespace-pre text-green-300">{prompt}</span>
			<input
				bind:this={field}
				bind:value={typed}
				{onkeydown}
				type="text"
				class="min-w-0 flex-1 border-0 bg-transparent p-0 font-mono text-sm text-slate-100 outline-none focus:ring-0"
				aria-label="Type a command and press Enter"
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				maxlength="500"
			/>
		</label>
	</div>
</div>
