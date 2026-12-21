<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The About page: a bento grid of tiles like the front page, with purple as its accent colour
	// (the rest of the site stays orange). The short intro comes from
	// src/content/about/about-the-club.md. Everything else is written here so it can sit in tiles.
	// The page is a draft until that file says `published: true`, and a notice says so.
	import { resolve } from '$app/paths';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
	import Belt from '#lib/components/Belt.svelte';
	import Tile from '#lib/components/home/Tile.svelte';
	import { BELTS } from '#lib/belts.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// What ninjas make
	const makes = [
		{ title: 'Games', icon: 'gamepad-2' },
		{ title: 'Websites', icon: 'globe' },
		{ title: 'Robots', icon: 'bot' },
		{ title: 'Pixel art', icon: 'palette' }
	] as const;

	// The questions parents ask. Only facts the club has confirmed go here.
	const questions = [
		{ q: 'Who can come?', a: 'Young people aged 7 to 17.' },
		{ q: 'Does it cost anything?', a: 'No. CarrickDojo is run entirely by volunteers.' },
		{
			q: 'What should we bring?',
			a: 'A laptop if you have one. The Dojo has some that ninjas can use.'
		},
		{
			q: 'When and where do you meet?',
			a: 'Tuesdays, 19:00 to 20:00, at The Hive on the Dublin Road in Carrick-on-Shannon.'
		}
	];

	const link = 'font-semibold text-primary underline underline-offset-4';
	const heading = 'font-heading text-sm font-bold tracking-widest text-primary uppercase';
</script>

<svelte:head>
	<title>About | CarrickDojo Club</title>
	<meta
		name="description"
		content="About CarrickDojo, the CoderDojo in Carrick-on-Shannon, for young people aged 7 to 17."
	/>
	{#if !data.page.published}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<div class="about mx-auto grid w-full max-w-page gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
	<Tile
		order={0}
		class="justify-center gap-4 border-primary/30 bg-primary/10 sm:col-span-2 lg:col-span-3 lg:flex-row lg:items-center lg:gap-8"
	>
		<img src={roundel} alt="" width="96" height="96" class="roundel size-20 shrink-0 lg:size-24" />
		<div>
			<p class={heading}>CoderDojo · Carrick-on-Shannon</p>
			<h1 class="mt-2 font-heading text-3xl font-bold sm:text-4xl">About CarrickDojo</h1>
			<div class="mt-3 max-w-2xl text-lg"><data.content /></div>
			{#if !data.page.published}
				<p class="mt-3 text-sm text-muted-foreground">
					<strong>Draft.</strong> The mentors will read this page before it is published.
				</p>
			{/if}
		</div>
	</Tile>

	<Tile order={1} class="group">
		<SetIcon name="map-pin" class="icon size-8 text-primary" />
		<h2 class="mt-3 font-heading text-xl font-bold">Where</h2>
		<p class="mt-2 text-muted-foreground">
			<a href="https://the-hive.ie/" class={link}>The Hive</a>, Dublin Road, Carrick-on-Shannon, Co.
			Leitrim.
		</p>
	</Tile>
	<Tile order={2} class="group">
		<SetIcon name="calendar-days" class="icon size-8 text-primary" />
		<h2 class="mt-3 font-heading text-xl font-bold">When</h2>
		<p class="mt-2 text-muted-foreground">
			Tuesdays, 19:00 to 20:00. For young people aged 7 to 17.
		</p>
	</Tile>
	<Tile order={3} class="group sm:col-span-2 lg:col-span-1">
		<SetIcon name="hand-heart" class="icon size-8 text-primary" />
		<h2 class="mt-3 font-heading text-xl font-bold">Free</h2>
		<p class="mt-2 text-muted-foreground">No cost. We are an entirely volunteer-run club.</p>
	</Tile>

	<Tile order={0}>
		<h2 class={heading}>Our story</h2>
		<p class="mt-3 font-heading text-4xl font-bold">2015</p>
		<p class="mt-2 text-muted-foreground">
			CarrickDojo was founded in 2015. We are one of the longest-running CoderDojo clubs in the West
			of Ireland.
		</p>
	</Tile>
	<Tile order={1} class="sm:col-span-2">
		<h2 class={heading}>What ninjas make</h2>
		<ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
			{#each makes as item (item.title)}
				<li
					class="make flex flex-col items-center gap-2 rounded-2xl border border-foreground/15 p-4 text-center transition duration-200 hover:-translate-y-1 hover:border-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
				>
					<SetIcon name={item.icon} class="size-8 text-primary" />
					<span class="font-semibold">{item.title}</span>
				</li>
			{/each}
		</ul>
	</Tile>

	<Tile order={2} class="sm:col-span-2 lg:col-span-3">
		<h2 class={heading}>Belts</h2>
		<p class="mt-3">Ninjas earn belts as they learn, from white to black.</p>
		<!-- A light strip behind the belts, so the black belt shows up in the night theme too -->
		<ul
			class="mt-4 flex flex-wrap gap-2 self-start rounded-2xl bg-stone-100 p-3"
			aria-label="The eight belts"
		>
			{#each BELTS as belt, index (belt.id)}
				<li class="belt" style:--n={index}>
					<Belt hex={belt.hex} state="earned" class="h-7 w-16" />
					<span class="sr-only">{belt.label} belt</span>
				</li>
			{/each}
		</ul>
	</Tile>

	<Tile order={0} class="sm:col-span-2">
		<h2 class={heading}>Questions parents ask</h2>
		<div class="mt-3 divide-y divide-foreground/15">
			{#each questions as item (item.q)}
				<details class="group py-3">
					<summary
						class="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					>
						{item.q}
						<SetIcon
							name="chevron-down"
							class="size-5 shrink-0 text-primary transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
						/>
					</summary>
					<p class="answer mt-2 text-muted-foreground">{item.a}</p>
				</details>
			{/each}
			<p class="pt-3">
				Registration for the new year opens soon.
				<a href={resolve('/(public)/register')} class={link}>See what to expect</a>.
			</p>
		</div>
	</Tile>
	<Tile
		order={1}
		href="{resolve('/(public)/contact')}?topic=volunteering"
		label="Volunteer with us: contact form"
		class="justify-between bg-primary/10"
	>
		<div>
			<SetIcon name="hand-heart" class="size-8 text-primary" />
			<h2 class="mt-3 font-heading text-xl font-bold">Volunteer with us</h2>
			<p class="mt-2 text-muted-foreground">
				We are always glad of new mentors. You do not need to be an expert.
			</p>
		</div>
		<span class="mt-5 font-semibold text-primary">
			Get in touch
			<span
				aria-hidden="true"
				class="inline-block transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
			>
				→
			</span>
		</span>
	</Tile>

	<Tile order={2}>
		<h2 class={heading}>Built in the open</h2>
		<p class="mt-3 text-muted-foreground">
			This is the club's own site, and ninjas can read how it works and help improve it. The guides
			explain each part in plain words.
		</p>
		<p class="mt-3">
			<a href={resolve('/(public)/team/[...slug]', { slug: 'start-here/welcome' })} class={link}>
				Start with Welcome
			</a>
			·
			<a href="https://github.com/carrickdojo/carrickdojo-club" class={link}>GitHub</a>
		</p>
	</Tile>
	<Tile order={0} class="group">
		<SetIcon name="shield-check" class="icon size-8 text-primary" />
		<h2 class="mt-3 font-heading text-xl font-bold">Safe and private</h2>
		<p class="mt-2">
			<a href={resolve('/(public)/safeguarding')} class={link}>Safeguarding</a>,
			<a href={resolve('/(public)/our-approach')} class={link}>our approach to data</a> and our
			<a href={resolve('/(public)/privacy')} class={link}>privacy page</a>.
		</p>
	</Tile>
	<Tile order={1} class="sm:col-span-2 lg:col-span-1">
		<h2 class={heading}>Find us</h2>
		<p class="mt-3">
			For news, visit <a href="https://carrickdojo.com" class={link}>carrickdojo.com</a>. To ask us
			anything, use the <a href={resolve('/(public)/contact')} class={link}>contact form</a>.
		</p>
	</Tile>

	<Tile order={2} class="sm:col-span-2 lg:col-span-3">
		<p>
			Thank you to <a href="https://the-hive.ie/" class={link}>The Hive</a> for providing their brilliant
			facilities.
		</p>
	</Tile>
</div>

<style>
	/* Purple is this page's accent colour. Every `accent` class below this point (text-primary,
	   bg-primary, border-primary) picks it up. Night has a lighter purple so it stays easy to read. */
	.about {
		--primary: #6d28d9;
	}
	:global([data-theme='night']) .about {
		--primary: #a78bfa;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='day'])) .about {
			--primary: #a78bfa;
		}
	}

	/* The roundel spins in once */
	.roundel {
		animation: spin-in 1s ease-out both;
	}
	@keyframes spin-in {
		from {
			opacity: 0;
			transform: rotate(-180deg) scale(0.6);
		}
	}

	/* The icons on the fact tiles lift when you point at the tile */
	:global(.about .group:hover .icon) {
		transform: translateY(-0.25rem);
	}
	:global(.about .icon) {
		transition: transform 0.2s;
	}

	/* The belts pop in one after another, like earning them */
	.belt {
		animation: pop 0.4s ease-out both;
		animation-delay: calc(var(--n) * 120ms);
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.5) rotate(-8deg);
		}
	}

	/* An answer fades in when its question opens */
	.answer {
		animation: fade 0.25s ease-out;
	}
	@keyframes fade {
		from {
			opacity: 0;
			transform: translateY(-0.25rem);
		}
	}

	/* Less movement: everything shows at once and nothing lifts */
	@media (prefers-reduced-motion: reduce) {
		.roundel,
		.belt,
		.answer {
			animation: none;
		}
		:global(.about .group:hover .icon) {
			transform: none;
		}
		:global(.about .icon) {
			transition: none;
		}
	}
</style>
