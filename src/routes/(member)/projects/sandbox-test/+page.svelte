<script lang="ts">
	// The sandbox check: a page to try the sandbox on. It starts with code that tries to break out,
	// and every line it prints should say PASS. Mentors can change the code to try other things.
	import SandboxFrame from '#lib/components/SandboxFrame.svelte';
	import { SANDBOX_TEST } from '#lib/sandbox-test.ts';
	import type { SandboxLine } from '#lib/sandbox.ts';
	import Page from '#lib/components/Page.svelte';

	let code = $state(SANDBOX_TEST);
	let lines = $state<SandboxLine[]>([]);
	let frame = $state<{ run: () => void; stop: () => void }>();

	// Keep the last 200 lines, so a loop that prints for ever can't fill the page
	function add(line: SandboxLine): void {
		lines = [...lines.slice(-199), line];
	}

	const buttonClass =
		'rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-5 py-2 font-semibold hover:border-primary';
</script>

<svelte:head>
	<title>Sandbox check | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-4">
	<h1 class="text-3xl font-bold">Sandbox check</h1>
	<p>
		This runs code in the safe box that members' projects will use. Press Run: every line below
		should say PASS. You can change the code and try other things.
	</p>

	<label for="code" class="block font-semibold">Code</label>
	<textarea
		id="code"
		bind:value={code}
		rows="10"
		spellcheck="false"
		class="w-full rounded border border-muted-foreground/50 bg-background px-3 py-2 font-mono text-sm"
	></textarea>

	<div class="flex gap-3">
		<button
			type="button"
			class={buttonClass}
			onclick={() => {
				lines = [];
				frame?.run();
			}}
		>
			Run
		</button>
		<button type="button" class={quietButtonClass} onclick={() => frame?.stop()}>Stop</button>
	</div>

	<SandboxFrame bind:this={frame} {code} online={add} class="h-48" />

	<h2 class="text-xl font-bold">Console</h2>
	<pre
		aria-live="polite"
		class="min-h-16 rounded border border-muted-foreground/30 p-3 text-sm whitespace-pre-wrap">{#each lines as line, index (index)}<span
				class={line.level === 'error' || line.text.startsWith('FAIL')
					? 'font-bold text-destructive'
					: ''}
				>{line.text}
</span>{:else}Nothing yet.{/each}</pre>
</Page>
