<script lang="ts">
	// The footer along the bottom of every page. On the left: Privacy, Team docs, Site information, About and Contact us,
	// as icons with their names in tooltips. In the middle: the copyright, which links home. On the
	// right: the robot switch, the full screen button, the theme button, and the build, with its short commit number above a button that opens
	// the commit on GitHub.
	import { resolve } from '$app/paths';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import BotIcon from '@lucide/svelte/icons/bot';
	import BotOffIcon from '@lucide/svelte/icons/bot-off';
	import GitCommitIcon from '@lucide/svelte/icons/git-commit-horizontal';
	import InfoIcon from '@lucide/svelte/icons/info';
	import MailIcon from '@lucide/svelte/icons/mail';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { buildInfo } from '#lib/build-info.ts';
	import FooterButton from '#lib/components/FooterButton.svelte';
	import RainbowStrip from '#lib/components/RainbowStrip.svelte';
	import FullscreenToggle from '#lib/components/FullscreenToggle.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { mascot } from '#lib/mascot/mascot.svelte.ts';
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
</script>

<footer class="shrink-0 bg-bg text-sm print:hidden">
	<RainbowStrip />
	<Tooltip.Provider delayDuration={0}>
		<div class="mx-auto grid max-w-page grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-1.5">
			<nav aria-label="About this site" class="flex items-center gap-1">
				{#if privacy}
					<FooterButton label="Privacy" colour="club" href={resolve('/(public)/privacy')}>
						<ShieldCheckIcon class="size-5" />
					</FooterButton>
				{/if}
				<FooterButton
					label="Team docs"
					colour="club"
					href={resolve('/(public)/team/[...slug]', { slug: 'start-here/welcome' })}
				>
					<BookOpenIcon class="size-5" />
				</FooterButton>
				<FooterButton
					label="Site information"
					colour="club"
					href={resolve('/(public)/team/[...slug]', { slug: 'reference/site-information' })}
				>
					<InfoIcon class="size-5" />
				</FooterButton>
				{#if about}
					<FooterButton label="About" colour="club" href={resolve('/(public)/about')}>
						<UsersIcon class="size-5" />
					</FooterButton>
				{/if}
				<FooterButton label="Contact us" colour="club" href={resolve('/(public)/contact')}>
					<MailIcon class="size-5" />
				</FooterButton>
			</nav>

			<a href={resolve('/(public)')} class="text-muted hover:text-accent">© {year} CarrickDojo</a>

			<div class="flex items-end justify-end gap-1">
				<FooterButton
					label={mascot.enabled ? 'Turn Sionna the robot off' : 'Turn Sionna the robot on'}
					onclick={() => mascot.setEnabled(!mascot.enabled)}
				>
					{#if mascot.enabled}
						<BotIcon class="size-5" />
					{:else}
						<BotOffIcon class="size-5" />
					{/if}
				</FooterButton>
				<FullscreenToggle />
				<ThemeToggle />
				{#if commitUrl}
					<FooterButton label="Build {buildInfo.commit} on GitHub" href={commitUrl} round={false}>
						<span class="font-mono text-[0.65rem] leading-none">{buildInfo.commit}</span>
						<GitCommitIcon class="size-5" />
					</FooterButton>
				{:else}
					<span
						class="flex flex-col items-center p-1.5 text-muted"
						title="A build on this computer"
					>
						<span class="font-mono text-[0.65rem] leading-none">{buildInfo.commit}</span>
						<GitCommitIcon class="size-5" />
					</span>
				{/if}
			</div>
		</div>
	</Tooltip.Provider>
</footer>
