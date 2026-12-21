<script lang="ts">
	// The pretend `nano` editor that opens inside the terminal simulator. It only edits text in the
	// page: saving goes through `onsave`, which writes to the simulator's pretend files.
	// Keys, as in the real nano: Ctrl+O saves ("writes out"), Ctrl+X leaves. The buttons do the same,
	// so it also works on a phone.
	import type { EditRequest } from '#lib/terminal-simulator/index.ts';

	let {
		request,
		onsave,
		onexit
	}: {
		request: EditRequest;
		// Saves the text. Gives back an error message, or null if it worked.
		onsave: (content: string) => string | null;
		onexit: () => void;
	} = $props();

	// The editor opens with the file's text and then keeps its own copy, so reading `request` once is right.
	// svelte-ignore state_referenced_locally
	let text = $state(request.content);
	// svelte-ignore state_referenced_locally
	let saved = $state(request.exists ? request.content : null);
	// svelte-ignore state_referenced_locally
	let message = $state(request.exists ? '' : 'New File');
	let asking = $state(false);
	let area: HTMLTextAreaElement | undefined = $state();

	const modified = $derived(text !== (saved ?? ''));

	$effect(() => {
		area?.focus();
	});

	const lineCount = (value: string) =>
		value === '' ? 0 : value.replace(/\n$/, '').split('\n').length;

	// Returns true if it worked
	function save(): boolean {
		const problem = onsave(text);
		if (problem) {
			message = `[ ${problem} ]`;
			return false;
		}
		saved = text;
		const lines = lineCount(text);
		message = `[ Wrote ${lines} ${lines === 1 ? 'line' : 'lines'} ]`;
		return true;
	}

	function leave() {
		if (modified) {
			asking = true;
		} else {
			onexit();
		}
	}

	function answer(choice: 'yes' | 'no' | 'cancel') {
		if (choice === 'cancel') {
			asking = false;
			area?.focus();
		} else if (choice === 'no' || save()) {
			onexit();
		} else {
			asking = false;
		}
	}

	function onkeydown(event: KeyboardEvent) {
		const key = event.key.toLowerCase();
		if (asking) {
			if (key === 'y' || key === 'n' || key === 'escape' || (event.ctrlKey && key === 'c')) {
				event.preventDefault();
				answer(key === 'y' ? 'yes' : key === 'n' ? 'no' : 'cancel');
			}
		} else if (event.ctrlKey && key === 'o') {
			event.preventDefault();
			save();
		} else if (event.ctrlKey && key === 'x') {
			event.preventDefault();
			leave();
		}
	}

	const button =
		'rounded bg-slate-700 px-2 py-1 text-xs text-slate-100 hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-300';
</script>

<svelte:window {onkeydown} />

<div class="flex h-96 flex-col bg-slate-950 font-mono text-sm text-slate-100">
	<div class="flex justify-between bg-slate-200 px-3 py-1 text-slate-900">
		<span>GNU nano 7.2</span>
		<span>{request.name}{modified ? ' (Modified)' : ''}</span>
	</div>
	<textarea
		bind:this={area}
		bind:value={text}
		class="min-h-0 flex-1 resize-none border-0 bg-transparent p-3 font-mono text-sm text-slate-100 outline-none focus:ring-0"
		aria-label="Text of {request.name}"
		spellcheck="false"
		autocomplete="off"
		autocapitalize="off"
		maxlength="20000"></textarea>
	<div class="px-3 py-1 text-center text-slate-300" role="status">
		{#if asking}
			Save modified buffer? Y for yes, N for no, Ctrl+C to cancel.
		{:else}
			{message || '\u00a0'}
		{/if}
	</div>
	<div class="flex flex-wrap gap-2 border-t border-slate-700 bg-slate-900 px-3 py-2">
		{#if asking}
			<button type="button" class={button} onclick={() => answer('yes')}>Yes (Y)</button>
			<button type="button" class={button} onclick={() => answer('no')}>No (N)</button>
			<button type="button" class={button} onclick={() => answer('cancel')}>Cancel (Ctrl+C)</button>
		{:else}
			<button type="button" class={button} onclick={save}>💾 Write Out (Ctrl+O)</button>
			<button type="button" class={button} onclick={leave}>🚪 Exit (Ctrl+X)</button>
		{/if}
	</div>
</div>
