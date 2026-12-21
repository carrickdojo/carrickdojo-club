<script lang="ts">
	// A tiny live demo for one motion setting on the account page, so a member can see what the choice
	// does before saving it. `moves` is whether this choice lets it move (the page works that out from
	// the choice and the browser's own reduce-motion setting). If it may not move, the button says so
	// and the picture stays still, which is exactly what the rest of the site will do.
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { MotionAspect } from '#lib/motion.ts';

	let { kind, moves }: { kind: MotionAspect; moves: boolean } = $props();

	// Counts presses, so each press starts the animation again
	let run = $state(0);
	let told = $state(false);
	const playing = $derived(moves && run > 0);

	function tryIt() {
		told = true;
		if (moves) run += 1;
	}
</script>

<div class="flex items-center gap-3">
	<div
		class="relative flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-muted-foreground/30 bg-background"
		aria-hidden="true"
	>
		{#key run}
			{#if kind === 'avatars'}
				<span class="text-primary {playing ? 'demo-bob' : ''}">
					<SetIcon name="smile" class="size-9" />
				</span>
			{:else if kind === 'sionna'}
				<span class="absolute left-2 text-primary {playing ? 'demo-run' : ''}">
					<SetIcon name="bot" class="size-9" />
				</span>
			{:else if kind === 'cards'}
				<span
					class="block h-11 w-8 rounded border-2 border-primary bg-card {playing
						? 'demo-tilt'
						: ''}"
				></span>
			{:else if kind === 'celebrations'}
				<span class="text-primary {playing ? 'demo-pop' : ''}">
					<SetIcon name="trophy" class="size-9" />
				</span>
			{:else if kind === 'stats'}
				<span class="block h-3 w-20 overflow-hidden rounded-full bg-muted">
					<span class="block h-full w-full rounded-full bg-primary {playing ? 'demo-fill' : ''}"
					></span>
				</span>
			{:else if kind === 'footer'}
				<span
					class="block size-9 rounded-full border-4 border-primary border-t-cat-yellow {playing
						? 'demo-spin'
						: ''}"
				></span>
			{:else}
				<span class="absolute inset-y-0 left-0 w-3 bg-primary {playing ? 'demo-slide' : ''}"></span>
				<span class="block h-9 w-14 rounded bg-card {playing ? 'demo-slide' : ''}"></span>
			{/if}
		{/key}
	</div>
	<div class="min-w-0">
		<button
			type="button"
			onclick={tryIt}
			class="rounded-full border-2 border-muted-foreground/50 px-4 py-1 text-sm font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		>
			Try it
		</button>
		<p role="status" class="mt-1 text-sm text-muted-foreground">
			{#if !told}
				{moves ? 'With this choice it moves.' : 'With this choice it stays still.'}
			{:else if moves}
				That is how it moves.
			{:else}
				Nothing moves. This is what the site will do.
			{/if}
		</p>
	</div>
</div>

<style>
	.demo-bob {
		animation: bob 0.5s ease-in-out 3;
	}
	.demo-run {
		animation: run 1.4s ease-in-out both;
	}
	.demo-tilt {
		animation: tilt 1.2s ease-in-out both;
	}
	.demo-pop {
		animation: pop 0.8s ease-out both;
	}
	.demo-fill {
		animation: fill 1.2s ease-out both;
	}
	.demo-slide {
		animation: slide 0.8s ease-out both;
	}
	@keyframes bob {
		50% {
			transform: translateY(-8px);
		}
	}
	@keyframes run {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(60px);
		}
	}
	@keyframes tilt {
		25% {
			transform: rotate(-12deg);
		}
		75% {
			transform: rotate(12deg);
		}
	}
	@keyframes pop {
		0% {
			transform: scale(0.2);
		}
		70% {
			transform: scale(1.3);
		}
	}
	@keyframes fill {
		from {
			transform: translateX(-100%);
		}
	}
	@keyframes slide {
		from {
			transform: translateX(-120%);
		}
	}
	.demo-spin {
		animation: spin 0.8s ease-in-out 2;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
