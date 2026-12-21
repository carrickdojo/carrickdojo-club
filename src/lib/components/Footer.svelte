<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The footer along the bottom of every page. On the left: Privacy, Team docs, Site information, About and Contact us,
	// as icons with their names in tooltips. In the middle: the copyright, which links home. On the
	// right: the robot switch, the full screen button, the theme button, and the build, with its short commit number above a button that opens
	// the commit on GitHub.
	import { resolve } from '$app/paths';
	import { buildInfo } from '#lib/build-info.ts';
	import FooterButton from '#lib/components/FooterButton.svelte';
	import RainbowStrip from '#lib/components/RainbowStrip.svelte';
	import FullscreenToggle from '#lib/components/FullscreenToggle.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { mascot } from '#lib/mascot/mascot.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { session } from '#lib/session.svelte.ts';
	import roundel from '#lib/assets/coderdojo-roundel-leitrim.svg';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	// Privacy and About only show when their pages are published (or while developing), because a
	// link to an unpublished page would stop the site being built. The layout works this out.
	let { privacy, about }: { privacy: boolean; about: boolean } = $props();

	// The year the site was built, and the commit on GitHub. A build on a laptop has no commit.
	const year = new Date(buildInfo.built).getFullYear();
	const commitUrl =
		buildInfo.commitFull === 'local'
			? undefined
			: `https://github.com/carrickdojo/carrickdojo-club/commit/${buildInfo.commitFull}`;

	// The club badge in the middle is a Catherine wheel: it turns slowly and throws sparks in the
	// club's colours, and spins up when pointed at. It only moves when the member's "Footer wheel"
	// setting allows, and not before their settings have arrived (a visitor has none to wait for).
	const moves = $derived(motion.allowed('footer') && (motion.loaded || session.signedIn === false));
	// Gold and green are Leitrim's colours, so the sparks alternate between them
	const SPARKS = Array.from({ length: 12 }, (_, index) => ({
		index,
		colour: index % 2 === 0 ? 'gold' : 'green'
	}));
	let badge: HTMLImageElement | undefined = $state();
	let hot = $state(false);
	let wheel: Animation | undefined;
	// One slow turn every six seconds. The speed changes smoothly through `updatePlaybackRate`.
	$effect(() => {
		if (!badge || !moves) return;
		wheel = badge.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
			duration: 6000,
			iterations: Infinity
		});
		return () => {
			wheel?.cancel();
			wheel = undefined;
		};
	});
	function heat(on: boolean) {
		hot = on;
		wheel?.updatePlaybackRate(on ? 8 : 1);
	}
</script>

<footer class="shrink-0 bg-background text-sm print:hidden">
	<RainbowStrip />
	<Tooltip.Provider delayDuration={0}>
		<div class="mx-auto grid max-w-page grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-1.5">
			<nav aria-label="About this site" class="flex items-center gap-1">
				{#if privacy}
					<FooterButton label="Privacy" colour="yellow" href={resolve('/(public)/privacy')}>
						<SetIcon name="shield-check" class="size-5" />
					</FooterButton>
				{/if}
				<FooterButton
					label="Team docs"
					colour="learn"
					href={resolve('/(public)/team/[...slug]', { slug: 'start-here/welcome' })}
				>
					<SetIcon name="book-open" class="size-5" />
				</FooterButton>
				<FooterButton
					label="Site information"
					colour="sessions"
					href={resolve('/(public)/team/[...slug]', { slug: 'reference/site-information' })}
				>
					<SetIcon name="info" class="size-5" />
				</FooterButton>
				{#if about}
					<FooterButton label="About" colour="me" href={resolve('/(public)/about')}>
						<SetIcon name="users" class="size-5" />
					</FooterButton>
				{/if}
				<FooterButton label="Contact us" colour="make" href={resolve('/(public)/contact')}>
					<SetIcon name="mail" class="size-5" />
				</FooterButton>
			</nav>

			<a
				href={resolve('/(public)')}
				class="label flex items-center gap-2"
				onpointerenter={() => heat(true)}
				onpointerleave={() => heat(false)}
				onfocus={() => heat(true)}
				onblur={() => heat(false)}
			>
				<span class="wheel" class:hot aria-hidden="true">
					{#if moves}
						{#each SPARKS as spark (spark.index)}
							<span class="spark {spark.colour}" style:--i={spark.index}></span>
						{/each}
					{/if}
					<img bind:this={badge} src={roundel} alt="" width="24" height="24" class="size-6" />
				</span>
				{year} CarrickDojo
			</a>

			<div class="flex items-end justify-end gap-1">
				<FooterButton
					label={mascot.enabled ? 'Turn Sionna the robot off' : 'Turn Sionna the robot on'}
					colour="make"
					onclick={() => mascot.setEnabled(!mascot.enabled)}
				>
					{#if mascot.enabled}
						<SetIcon name="bot" class="size-5" />
					{:else}
						<SetIcon name="bot-off" class="size-5" />
					{/if}
				</FooterButton>
				<FullscreenToggle />
				<ThemeToggle />
				{#if commitUrl}
					<FooterButton label="Build {buildInfo.commit} on GitHub" href={commitUrl} round={false}>
						<span class="font-mono text-[0.65rem] leading-none">{buildInfo.commit}</span>
						<SetIcon name="git-commit-horizontal" class="size-5" />
					</FooterButton>
				{:else}
					<span
						class="flex flex-col items-center p-1.5 text-muted-foreground"
						title="A build on this computer"
					>
						<span class="font-mono text-[0.65rem] leading-none">{buildInfo.commit}</span>
						<SetIcon name="git-commit-horizontal" class="size-5" />
					</span>
				{/if}
			</div>
		</div>
	</Tooltip.Provider>
</footer>

<style>
	.wheel {
		position: relative;
		display: inline-flex;
		width: 1.5rem;
		height: 1.5rem;
		transition: transform 300ms ease;
	}
	.wheel.hot {
		transform: scale(1.2);
	}
	/* A spark leaves the rim and curves away as it fades, like a Catherine wheel */
	.spark {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 4px;
		height: 4px;
		margin: -2px;
		border-radius: 9999px;
		opacity: 0;
		pointer-events: none;
		animation: fling 3.2s ease-out infinite;
		animation-delay: calc(var(--i) * -0.27s);
	}
	.spark.gold {
		background: #fdc82f;
	}
	.spark.green {
		background: #0b8a43;
	}
	:global([data-theme='night']) .spark.green {
		background: #4ade80;
	}
	/* Green words with a gold line under them: readable on cream and at night. The gold line grows when
	   the badge is pointed at. */
	.label {
		color: #0b6b34;
		font-weight: 700;
		text-decoration: underline #fdc82f 2px;
		text-underline-offset: 4px;
		transition: text-decoration-thickness 200ms ease;
	}
	:global([data-theme='night']) .label {
		color: #4ade80;
	}
	.label:hover,
	.label:focus-visible {
		text-decoration-thickness: 4px;
	}
	.hot .spark {
		animation-duration: 0.9s;
		animation-delay: calc(var(--i) * -0.075s);
		width: 5px;
		height: 5px;
		margin: -2.5px;
	}
	@keyframes fling {
		0% {
			opacity: 0;
			transform: rotate(calc(var(--i) * 30deg)) translateX(10px) scale(1);
		}
		12% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: rotate(calc(var(--i) * 30deg + 140deg)) translateX(34px) scale(0.2);
		}
	}
</style>
