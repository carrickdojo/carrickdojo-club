<script lang="ts">
	// A safe box for running a member's code (an HTML page with CSS and JavaScript). Every tool that
	// runs members' code uses this one component, so the safety rules live in one place. See
	// `src/lib/sandbox.ts` for how it keeps the site safe.
	//
	// Use it like this:
	//   <SandboxFrame bind:this={frame} {code} online={(line) => ...} />
	//   frame.run()   starts (or restarts) the code      frame.stop()   ends it
	import { page } from '$app/state';
	import { buildSrcdoc, toLine, type SandboxLine } from '#lib/sandbox.ts';

	let {
		code,
		online,
		class: className = ''
	}: {
		// The member's page: HTML, with <style> and <script> inside if they like
		code: string;
		// Called for each line the code prints with console.log, and for its errors
		online?: (line: SandboxLine) => void;
		class?: string;
	} = $props();

	let srcdoc = $state('');
	// Changing the key makes a fresh frame, so Run always starts from a clean page
	let key = $state(0);
	let frame = $state<HTMLIFrameElement>();

	// Starts the code. Says so if the code is too big.
	export function run(): void {
		const doc = buildSrcdoc(code, page.url.origin);
		if (doc === undefined) {
			online?.({ level: 'error', text: 'This is too big to run (the most is 256 KB).' });
			return;
		}
		srcdoc = doc;
		key += 1;
	}

	// Ends the code at once by taking the frame away
	export function stop(): void {
		srcdoc = '';
	}

	// Messages come from the frame, which has no real origin, so we check it is our frame that sent it
	function receive(event: MessageEvent): void {
		if (!frame || event.source !== frame.contentWindow) return;
		const line = toLine(event.data);
		if (line) online?.(line);
	}
</script>

<svelte:window onmessage={receive} />

<!-- sandbox="allow-scripts" is the important part: scripts may run, but with no `allow-same-origin`
     the frame is cut off from the site. We never add allow-same-origin, allow-top-navigation,
     allow-forms, allow-popups or allow-modals. -->
{#key key}
	{#if srcdoc}
		<iframe
			bind:this={frame}
			title="Output of the code"
			sandbox="allow-scripts"
			referrerpolicy="no-referrer"
			{srcdoc}
			class="w-full rounded border border-muted-foreground/30 bg-white {className}"
		></iframe>
	{:else}
		<div
			class="flex w-full items-center justify-center rounded border border-dashed border-muted-foreground/50 text-muted-foreground {className}"
		>
			Not running
		</div>
	{/if}
{/key}
