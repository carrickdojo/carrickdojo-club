<script lang="ts">
	// The web page tool: three code boxes (HTML, CSS, JavaScript), a Run button, and the result in
	// the sandbox beside them. It fills the screen like the pixel art tool: a toolbar along the top,
	// the code and the page side by side (or stacked, or the page alone) with a divider to drag, and
	// a console strip under the page. The owner can save and insert snippets. Anyone else who can see
	// the project gets the same screen read-only: they can still run it. Nothing runs until Run is
	// pressed, so a half-written endless loop can't freeze the page.
	import { beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import Columns2Icon from '@lucide/svelte/icons/columns-2';
	import ExpandIcon from '@lucide/svelte/icons/expand';
	import MonitorPlayIcon from '@lucide/svelte/icons/monitor-play';
	import PuzzleIcon from '@lucide/svelte/icons/puzzle';
	import Rows2Icon from '@lucide/svelte/icons/rows-2';
	import ShrinkIcon from '@lucide/svelte/icons/shrink';
	import CodeEditor from '#lib/components/CodeEditor.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import SandboxFrame from '#lib/components/SandboxFrame.svelte';
	import ImageGallery from '#lib/components/ImageGallery.svelte';
	import SnippetGallery from '#lib/components/SnippetGallery.svelte';
	import { imageTag, type LibraryImage, type PictureSize } from '#lib/images.ts';
	import ToolButton from '#lib/components/ToolButton.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { focus } from '#lib/focus.svelte.ts';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { WEB_HELP } from '#lib/pixel-help.ts';
	import type { SandboxLine } from '#lib/sandbox.ts';
	import { findSnippet, type Snippet } from '#lib/snippets.ts';
	import { currentTheme } from '#lib/theme.ts';
	import { buildPage, describeLine, tooBig, type WebPageData } from '#lib/webpage.ts';

	let {
		initial,
		readonly,
		libraryImages = [],
		libraryCategories = []
	}: {
		initial: WebPageData;
		readonly: boolean;
		libraryImages?: LibraryImage[];
		libraryCategories?: { id: string; label: string }[];
	} = $props();

	// What is in the three boxes now, and what was last saved (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let current = $state<WebPageData>({ ...initial });
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify(initial));
	let serialized = $derived(JSON.stringify(current));
	let dirty = $derived(!readonly && serialized !== saved);

	const tabs = [
		{ id: 'html', label: 'HTML', language: 'html' },
		{ id: 'css', label: 'CSS', language: 'css' },
		{ id: 'js', label: 'JavaScript', language: 'javascript' }
	] as const;
	let tab = $state<(typeof tabs)[number]['id']>('html');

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
			// Focus mode belongs to this tool: leave it when the tool goes away
			focus.on = false;
		};
	});

	// ---- layout ----
	// Side by side, stacked, or the page alone. `split` is how much of the space the code gets.
	let layout = $state<'side' | 'stacked' | 'result'>('side');
	let split = $state(50);
	let dragging = $state(false);
	let body = $state<HTMLDivElement>();
	let panelMotion = $derived(motion.allowed('screens') ? '' : 'animate-none! transition-none!');

	function drag(event: PointerEvent): void {
		if (!dragging || !body) return;
		const box = body.getBoundingClientRect();
		const fraction =
			layout === 'side'
				? (event.clientX - box.left) / box.width
				: (event.clientY - box.top) / box.height;
		split = Math.min(85, Math.max(15, Math.round(fraction * 100)));
	}
	function nudge(event: KeyboardEvent): void {
		const back = layout === 'side' ? 'ArrowLeft' : 'ArrowUp';
		const forward = layout === 'side' ? 'ArrowRight' : 'ArrowDown';
		if (event.key !== back && event.key !== forward) return;
		event.preventDefault();
		split = Math.min(85, Math.max(15, split + (event.key === back ? -5 : 5)));
	}

	// In browser full screen the tool takes the whole window. Where the browser can't do full screen,
	// the button only hides the header and footer, and Esc brings them back.
	$effect(() => {
		if (fullscreen.supported) focus.on = fullscreen.on;
	});
	function keydown(event: KeyboardEvent): void {
		// Ctrl+S saves from anywhere on the page (inside a code box the box has already done it)
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			const done = event.defaultPrevented;
			event.preventDefault();
			if (!done) save();
			return;
		}
		if (event.key === 'Escape' && focus.on && !fullscreen.supported) focus.on = false;
	}

	// ---- running ----
	let frame = $state<{ run: () => void; stop: () => void }>();
	let page = $derived(buildPage(current));
	// Where the JavaScript started when Run was pressed (the boxes may change after that)
	let ranFirstLine = 0;
	let lines = $state<string[]>([]);
	let consoleOpen = $state(false);
	let hadError = $state(false);

	function run(): void {
		lines = [];
		hadError = false;
		ranFirstLine = page.jsFirstLine;
		if (tooBig(current)) {
			lines = ['This is too big to run (the most is 256 KB).'];
			consoleOpen = true;
			return;
		}
		frame?.run();
	}

	// The console keeps the last 200 lines, so a loop that prints for ever can't fill the page.
	// It opens by itself when there is an error.
	function add(line: SandboxLine): void {
		lines = [...lines.slice(-199), describeLine(line, ranFirstLine)];
		if (line.level === 'error') {
			hadError = true;
			consoleOpen = true;
		}
	}

	// ---- snippets ----
	type Boxes = {
		insert: (t: string) => void;
		append: (t: string) => void;
		setDoc: (t: string) => void;
	};
	let boxes = $state<Record<string, Boxes | undefined>>({});
	let insertOpen = $state(false);
	// Which part of the Insert panel is showing
	let insertTab = $state<'snippets' | 'pictures'>('snippets');

	// Adds a snippet to what is there: HTML at the cursor, CSS and JavaScript at the end
	function insertSnippet(snippet: Snippet): void {
		const after = (existing: string, code: string): string =>
			(existing.trim() ? '\n\n' : '') + code + '\n';
		// Something it needs (our colour names, say) goes in first, if the CSS box doesn't have it yet.
		// The check is for the first custom property it defines, such as "--coder-main:".
		const needed = snippet.needs ? findSnippet(snippet.needs) : undefined;
		const marker = needed?.css?.match(/--[\w-]+:/)?.[0];
		if (needed?.css && marker && !current.css.includes(marker)) {
			boxes.css?.append(after(current.css, needed.css));
		}
		if (snippet.html) boxes.html?.insert(snippet.html + '\n');
		if (snippet.css) boxes.css?.append(after(current.css, snippet.css));
		if (snippet.js) boxes.js?.append(after(current.js, snippet.js));
		tab = snippet.html ? 'html' : snippet.css ? 'css' : 'js';
	}

	// Adds a picture from the library to the HTML box, at the cursor
	function insertImage(image: LibraryImage, size: PictureSize): void {
		boxes.html?.insert(imageTag(image, size) + '\n');
		tab = 'html';
	}

	// Replaces all three boxes with an example. Nothing is saved until Save is pressed.
	function useExample(example: Snippet): void {
		boxes.html?.setDoc(example.html ?? '');
		boxes.css?.setDoc(example.css ?? '');
		boxes.js?.setDoc(example.js ?? '');
		tab = 'html';
		insertOpen = false;
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();

	function save(): void {
		if (!readonly) saver?.save();
	}

	// Leaving with unsaved changes asks first, both for links inside the site and for closing the tab
	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});

	const buttonClass = 'rounded bg-accent px-4 py-1.5 font-semibold text-bg hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted/50 px-4 py-1.5 font-semibold hover:border-accent';
</script>

<svelte:window
	onkeydown={keydown}
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (dirty) event.preventDefault();
	}}
/>

<Tooltip.Provider delayDuration={400}>
	<div
		class="flex flex-col border border-muted/30 bg-bg {focus.on
			? 'fixed inset-0 z-30'
			: 'rounded md:h-[max(32rem,calc(100dvh-12rem))]'}"
	>
		<!-- Toolbar: code tabs, Run, Insert, layout, full screen, Save -->
		<div class="flex min-h-12 flex-wrap items-center gap-2 border-b border-muted/30 px-2 py-1">
			<div role="tablist" aria-label="Code" class="flex gap-1">
				{#each tabs as item (item.id)}
					<button
						type="button"
						role="tab"
						id="tab-{item.id}"
						aria-selected={tab === item.id}
						aria-controls="panel-{item.id}"
						class="rounded-t border-b-2 px-3 py-1.5 font-semibold {tab === item.id
							? 'border-accent'
							: 'border-transparent text-muted hover:border-muted/50'}"
						onclick={() => {
							tab = item.id;
							if (layout === 'result') layout = 'side';
						}}
					>
						{item.label}
					</button>
				{/each}
			</div>
			<span class="flex items-center gap-2">
				<button type="button" class={buttonClass} onclick={run}>Run</button>
				<button type="button" class={quietButtonClass} onclick={() => frame?.stop()}>Stop</button>
				{#if !readonly}
					<ToolButton
						label="Insert"
						help={WEB_HELP.insert}
						side="bottom"
						onclick={() => (insertOpen = true)}
					>
						<PuzzleIcon class="size-5" />
					</ToolButton>
				{/if}
			</span>
			<span class="ml-auto flex flex-wrap items-center gap-1">
				<ToolButton
					label="Side by side"
					help={WEB_HELP.sideBySide}
					active={layout === 'side'}
					side="bottom"
					onclick={() => (layout = 'side')}
				>
					<Columns2Icon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Stacked"
					help={WEB_HELP.stacked}
					active={layout === 'stacked'}
					side="bottom"
					onclick={() => (layout = 'stacked')}
				>
					<Rows2Icon class="size-5" />
				</ToolButton>
				<ToolButton
					label="Page only"
					help={WEB_HELP.previewOnly}
					active={layout === 'result'}
					side="bottom"
					onclick={() => (layout = 'result')}
				>
					<MonitorPlayIcon class="size-5" />
				</ToolButton>
				<ToolButton
					label={focus.on ? 'Leave full screen' : 'Full screen'}
					help={WEB_HELP.fullscreen}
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
				<span class="mx-1 flex items-center gap-2">
					{#if readonly}
						<span class="text-muted">Read only</span>
					{:else}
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

		<!-- The code and the page. On a small screen they stack, each with a set height. -->
		<div
			bind:this={body}
			onpointermove={drag}
			onpointerup={() => (dragging = false)}
			role="presentation"
			class="flex min-h-0 flex-1 flex-col {layout === 'side' ? 'md:flex-row' : ''}"
			style:--split="{split}%"
		>
			<section
				aria-label="Code"
				class="min-h-0 min-w-0 {layout === 'result'
					? 'hidden'
					: 'h-80 md:h-auto md:flex-none md:basis-(--split)'} {dragging
					? 'pointer-events-none'
					: ''}"
			>
				<!-- All three editors stay alive, so nothing is lost when you change tab. Only one shows. -->
				{#each tabs as item (item.id)}
					<div
						role="tabpanel"
						id="panel-{item.id}"
						aria-labelledby="tab-{item.id}"
						class="h-full {tab === item.id ? '' : 'hidden'}"
					>
						<CodeEditor
							bind:this={boxes[item.id]}
							value={initial[item.id]}
							language={item.language}
							{readonly}
							{dark}
							onchange={(text: string) => {
								current[item.id] = text;
							}}
							onrun={run}
							onsave={save}
							class="h-full rounded-none border-0"
						/>
					</div>
				{/each}
			</section>

			{#if layout !== 'result'}
				<!-- Drag to change how much room the code gets, or use the arrow keys -->
				<!-- A separator you can move is a widget, so it may take focus and keys -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					role="separator"
					tabindex="0"
					aria-orientation={layout === 'side' ? 'vertical' : 'horizontal'}
					aria-label="Change the size of the code and the page"
					aria-valuenow={split}
					aria-valuemin={15}
					aria-valuemax={85}
					class="hidden shrink-0 touch-none bg-muted/30 hover:bg-accent focus-visible:bg-accent md:block {layout ===
					'side'
						? 'w-1.5 cursor-col-resize'
						: 'h-1.5 cursor-row-resize'}"
					onpointerdown={(event) => {
						dragging = true;
						event.currentTarget.setPointerCapture(event.pointerId);
					}}
					onkeydown={nudge}
				></div>
			{/if}

			<section
				aria-label="Result"
				class="flex min-h-0 min-w-0 flex-col md:flex-1 {dragging ? 'pointer-events-none' : ''}"
			>
				<div class="min-h-72 flex-1 md:min-h-0">
					<SandboxFrame
						bind:this={frame}
						code={page.code}
						online={add}
						class="h-full rounded-none"
					/>
				</div>
				<!-- The console: a strip that opens by itself when there is an error -->
				<div class="border-t border-muted/30">
					<button
						type="button"
						class="flex w-full items-center gap-2 px-3 py-1.5 text-left font-semibold"
						aria-expanded={consoleOpen}
						onclick={() => (consoleOpen = !consoleOpen)}
					>
						{#if consoleOpen}
							<ChevronDownIcon class="size-4" />
						{:else}
							<ChevronUpIcon class="size-4" />
						{/if}
						Console
						{#if lines.length > 0}
							<span class="text-sm font-normal {hadError ? 'text-red-600' : 'text-muted'}">
								({lines.length}{hadError ? ', with an error' : ''})
							</span>
						{/if}
					</button>
					{#if consoleOpen}
						<pre
							aria-live="polite"
							class="max-h-40 min-h-12 overflow-auto border-t border-muted/30 p-3 text-sm whitespace-pre-wrap">{#each lines as line, index (index)}{line +
									'\n'}{:else}Nothing yet.{/each}</pre>
					{/if}
				</div>
			</section>
		</div>

		<p class="border-t border-muted/30 px-3 py-1 text-sm text-muted">
			Run: Ctrl+Enter{readonly ? '' : ' · Save: Ctrl+S'}. Nothing runs until you press Run.
		</p>
	</div>
</Tooltip.Provider>

{#if !readonly}
	<Sheet.Root bind:open={insertOpen}>
		<Sheet.Content
			side="right"
			class="gap-0 overflow-y-auto p-5 data-[side=right]:sm:max-w-xl {panelMotion}"
		>
			<Sheet.Header class="p-0 pb-4">
				<Sheet.Title class="text-xl font-bold">Insert</Sheet.Title>
				<Sheet.Description>
					Add a ready-made piece or a picture to your page, or start from a whole example. Nothing
					is saved until you press Save.
				</Sheet.Description>
			</Sheet.Header>
			<div
				role="tablist"
				aria-label="What to insert"
				class="mb-3 flex gap-1 border-b border-muted/30"
			>
				{#each [{ id: 'snippets', label: 'Snippets' }, { id: 'pictures', label: 'Pictures' }] as const as item (item.id)}
					<button
						type="button"
						role="tab"
						aria-selected={insertTab === item.id}
						class="-mb-px border-b-2 px-4 py-1.5 font-bold {insertTab === item.id
							? 'border-accent'
							: 'hover:text-text border-transparent text-muted'}"
						onclick={() => (insertTab = item.id)}
					>
						{item.label}
					</button>
				{/each}
			</div>
			{#if insertTab === 'pictures'}
				<ImageGallery
					oninsert={insertImage}
					images={libraryImages}
					categories={libraryCategories}
				/>
			{:else}
				<SnippetGallery oninsert={insertSnippet} onreplace={useExample} />
			{/if}
		</Sheet.Content>
	</Sheet.Root>
{/if}
