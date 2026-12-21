<script lang="ts">
	// The front page: a bento grid of tiles, like the front page of a newspaper. It has three
	// columns. The hero takes two columns and two rows, the news runs down the third column, and
	// below them come three cards. To add another row, add more <Tile>s at the end. Each tile says
	// how much room it takes (see Tile.svelte). On a phone the tiles stack in the order written here.
	import { resolve } from '$app/paths';
	import Hero from '#lib/components/home/Hero.svelte';
	import Tile from '#lib/components/home/Tile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// '2026-12-17' written as '17 Dec', in Irish style
	const shortDate = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC'
		});

	// The three cards. The stripe colours are belt colours, and the links are plain addresses.
	const cards = [
		{
			title: 'Ninjas',
			text: 'Sign in to see your belts and badges, and what you are working towards.',
			cta: 'Sign in',
			href: resolve('/(public)/signin'),
			stripe: 'bg-green-500'
		},
		{
			title: 'Mentors',
			text: 'Sign in to review pages, help run the club and keep our site safe.',
			cta: 'Sign in',
			href: resolve('/(public)/signin'),
			stripe: 'bg-violet-500'
		},
		{
			title: 'Register',
			text: 'Registration for the new year opens soon. Have a look at what to expect.',
			cta: 'Find out more',
			href: resolve('/(public)/register'),
			stripe: 'bg-orange-500'
		}
	];
</script>

<svelte:head>
	<title>CarrickDojo Club</title>
	<meta
		name="description"
		content="CarrickDojo, the CoderDojo in Carrick-on-Shannon: a coding club for young people, run by volunteer mentors."
	/>
</svelte:head>

<div class="mx-auto grid w-full max-w-page gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
	<Hero />

	<Tile order={1} class="sm:col-span-2 lg:col-span-1 lg:row-span-2">
		<h2 class="font-heading text-sm font-bold tracking-widest text-primary uppercase">
			Latest news
		</h2>
		{#if data.news.length > 0}
			<ul class="mt-4 divide-y divide-foreground/15">
				{#each data.news as item (item.date + item.text)}
					<li class="py-3 first:pt-0">
						<time
							datetime={item.date}
							class="font-heading text-xs font-semibold text-muted-foreground"
						>
							{shortDate(item.date)}
						</time>
						<p class="mt-1">{item.text}</p>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="mt-4 text-muted-foreground">Nothing new just yet. Check back soon.</p>
		{/if}
	</Tile>

	{#each cards as card, index (card.title)}
		<Tile
			order={2 + index}
			href={card.href}
			label="{card.title}: {card.cta}"
			class={index === 2 ? 'sm:col-span-2 lg:col-span-1' : ''}
		>
			<span aria-hidden="true" class="absolute inset-x-0 top-0 h-2 {card.stripe}"></span>
			<h2 class="mt-2 font-heading text-2xl font-bold">{card.title}</h2>
			<p class="mt-2 grow text-muted-foreground">{card.text}</p>
			<span class="mt-5 font-semibold text-primary">
				{card.cta}
				<span
					aria-hidden="true"
					class="inline-block transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
				>
					→
				</span>
			</span>
		</Tile>
	{/each}

	{#if data.welcome}
		<Tile order={5} class="sm:col-span-2 lg:col-span-3">
			<h2 class="font-heading text-2xl font-bold">{data.welcome.title}</h2>
			<div class="prose mt-3 max-w-none">
				<data.content />
			</div>
			<p class="mt-4">
				<a
					href={resolve('/(public)/our-approach')}
					class="font-semibold text-primary underline underline-offset-4"
				>
					How we handle data
				</a>
			</p>
		</Tile>
	{/if}
</div>
