<script lang="ts">
	// A public page with the terminal simulator. It is a tool, not a lesson: it has no server code and
	// no database, so it costs nothing to run. See src/lib/terminal-simulator/README.md.
	import TerminalWithChallenges from '#lib/components/TerminalWithChallenges.svelte';
	import Page from '#lib/components/Page.svelte';
</script>

<svelte:head>
	<title>Terminal simulator | CarrickDojo Club</title>
	<meta
		name="description"
		content="Practise Linux commands in a safe pretend terminal. Nothing you type can change your computer."
	/>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🖥️ Terminal simulator</h1>
	<p class="mb-4">
		A pretend Linux terminal for practising. It runs in your browser and
		<strong>nothing you type can change your computer</strong>. Make a mistake, then type
		<code>reset</code> to get the starter files back.
	</p>

	<TerminalWithChallenges set="first-commands" />

	<h2 class="mt-8 mb-2 text-xl font-semibold">🧭 What can I type?</h2>
	<ul class="list-disc space-y-1 pl-6">
		<li>
			<code>help</code> lists the commands. Add <code>--help</code> to any command to learn it.
		</li>
		<li>
			📂 Move around: <code>pwd</code>, <code>ls</code>, <code>cd</code>
		</li>
		<li>
			✏️ Make and change: <code>mkdir</code>, <code>touch</code>, <code>echo</code>,
			<code>cat</code>,
			<code>cp</code>, <code>mv</code>, <code>rm</code>
		</li>
		<li>
			🔎 Search: <code>grep</code>, <code>find</code>, <code>head</code>, <code>tail</code>,
			<code>wc</code>
		</li>
		<li>
			🔗 Join commands with <code>|</code>, or save output with <code>&gt;</code> and
			<code>&gt;&gt;</code>
		</li>
		<li>
			📦 <code>sudo apt install cowsay</code> adds a program. Try <code>apt search</code> and
			<code>apt list</code> too.
		</li>
		<li>
			📝 <code>nano notes.txt</code> edits a file. <kbd>Ctrl</kbd>+<kbd>O</kbd> saves,
			<kbd>Ctrl</kbd>+<kbd>X</kbd> leaves.
		</li>
		<li>
			⌨️ <kbd>↑</kbd> <kbd>↓</kbd> bring back earlier lines, <kbd>Tab</kbd> finishes names,
			<code>history</code> lists what you typed
		</li>
	</ul>
</Page>
