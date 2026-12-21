<script lang="ts">
	// A safe box for running a member's Python. It is not seen: the program's printing comes back as
	// messages, and the page around it (PythonPlayground.svelte) shows them. Like SandboxFrame.svelte it
	// is cut off from the site, and it can read only the Pyodide folder on our own site. See
	// `src/lib/python.ts` for how Python runs here and how the sandbox keeps the site safe.
	//
	// Use it like this:
	//   <PythonFrame bind:this={frame} onmessage={(message) => ...} />
	//   frame.run({ code, inputs, skip, seed })   starts the program (the first call also loads Python)
	//   frame.stop()                              ends everything at once
	import { page } from '$app/state';
	import { buildFrameDoc } from '#lib/python-runner.ts';
	import { toPyMessage, type PyMessage } from '#lib/python.ts';

	// What to run: the program, the answers given to input() so far, how many letters of output the
	// page already shows (so they are not shown twice), and the number the random numbers start from
	export type PythonJob = {
		code: string;
		inputs: string[];
		skip: number;
		seed: number;
		// True when checking a challenge: input() shows neither question nor answer
		quiet?: boolean;
	};

	let { onmessage }: { onmessage: (message: PyMessage) => void } = $props();

	// The frame only exists while Python is wanted. Taking it away ends the program and its worker.
	let srcdoc = $state('');
	let frame = $state<HTMLIFrameElement>();
	// True once the frame's page has loaded and can be sent messages
	let loaded = false;
	let queued: PythonJob | undefined;

	function post(job: PythonJob): void {
		frame?.contentWindow?.postMessage({ py: 'run', ...job }, '*');
	}

	export function run(job: PythonJob): void {
		if (!srcdoc) {
			// The first run: make the frame, which starts loading Python straight away
			srcdoc = buildFrameDoc(page.url.origin);
			loaded = false;
			queued = job;
		} else if (loaded) {
			post(job);
		} else {
			queued = job;
		}
	}

	// Ends the program at once by taking the frame away
	export function stop(): void {
		srcdoc = '';
		loaded = false;
		queued = undefined;
	}

	function opened(): void {
		loaded = true;
		if (queued) post(queued);
		queued = undefined;
	}

	// Messages come from the frame, which has no real origin, so we check it is our frame that sent it
	function receive(event: MessageEvent): void {
		if (!frame || event.source !== frame.contentWindow) return;
		const message = toPyMessage(event.data);
		if (message) onmessage(message);
	}
</script>

<svelte:window onmessage={receive} />

<!-- sandbox="allow-scripts" is the important part: scripts may run, but with no `allow-same-origin`
     the frame is cut off from the site. We never add allow-same-origin, allow-top-navigation,
     allow-forms, allow-popups or allow-modals. It has nothing to show, so it is hidden. -->
{#if srcdoc}
	<iframe
		bind:this={frame}
		title="Python (running your program)"
		sandbox="allow-scripts"
		referrerpolicy="no-referrer"
		{srcdoc}
		hidden
		onload={opened}
	></iframe>
{/if}
