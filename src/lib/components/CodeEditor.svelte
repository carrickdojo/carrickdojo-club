<script lang="ts">
	// One code editor box for one language. The editor library is loaded when the box appears, so
	// pages without an editor never download it. `value` is only the starting text: the box keeps its
	// own text, and tells the page about every change through `onchange`.
	import { onMount } from 'svelte';
	import type { Editor, EditorLanguage } from '#lib/code-editor.ts';

	let {
		value,
		language,
		readonly = false,
		dark = false,
		onchange,
		onrun,
		onsave,
		class: className = ''
	}: {
		value: string;
		language: EditorLanguage;
		readonly?: boolean;
		dark?: boolean;
		onchange?: (text: string) => void;
		onrun?: () => void;
		onsave?: () => void;
		class?: string;
	} = $props();

	let host = $state<HTMLDivElement>();
	let editor = $state<Editor>();

	onMount(() => {
		let alive = true;
		let made: Editor | undefined;
		void import('#lib/code-editor.ts').then(({ createEditor }) => {
			// The page may have gone while the library was loading
			if (!alive || !host) return;
			made = createEditor({
				parent: host,
				doc: value,
				language,
				readOnly: readonly,
				dark,
				onChange: (text) => onchange?.(text),
				onRun: () => onrun?.(),
				onSave: () => onsave?.()
			});
			editor = made;
		});
		return () => {
			alive = false;
			made?.destroy();
		};
	});

	// Used by the snippet gallery. They do nothing until the editor has loaded.
	export function insert(text: string): void {
		editor?.insert(text);
	}
	export function append(text: string): void {
		editor?.append(text);
	}
	export function setDoc(text: string): void {
		editor?.setDoc(text);
	}
	export function ready(): boolean {
		return editor !== undefined;
	}

	// Day and night can change while the editor is open
	$effect(() => {
		editor?.setDark(dark);
	});
</script>

<div bind:this={host} class="overflow-hidden rounded border border-muted-foreground/50 {className}">
	{#if !editor}
		<p class="p-3 text-muted-foreground">Loading the editor…</p>
	{/if}
</div>
