<script lang="ts">
	// The menu bar across the top of every page: About, Learn, Courses and Contact (the logo goes home). The current section is marked with
	// aria-current, which highlights it and tells screen readers where the reader is. When email
	// accounts are on, the right-hand side offers Sign in and Sign up, or Account once signed in.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { session } from '#lib/session.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { celebration } from '#lib/celebration.svelte.ts';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import NavIcon from '#lib/components/NavIcon.svelte';
	import RainbowStrip from '#lib/components/RainbowStrip.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { BELTS } from '#lib/belts.ts';
	import { COLOURS, NAV, categoryOf, currentItem, type ColourId } from '#lib/nav.ts';

	// Are email accounts switched on, and does Learn have a page to show? The layout tells us (see
	// src/routes/+layout.server.ts).
	let { accounts, learn }: { accounts: boolean; learn: boolean } = $props();

	// Who is looking is asked once for the whole site (see src/lib/session.svelte.ts). Until the
	// answer comes we show nothing, so a signed-in person never sees "Sign in" flash up first.
	const signedIn = $derived(session.signedIn);
	const me = $derived(session.me);

	$effect(() => {
		if (accounts) session.load();
	});

	// Tailwind classes shared by every menu link, plus the colour of the section it belongs to (the
	// same colours as the sidebar's categories, see COLOURS in nav.ts). `group` lets the icon react
	// when you point at the link. The ::after line under the words grows from the left on hover and
	// stays for the current page. motion-reduce turns the movement off for people who asked their
	// computer for less.
	const baseClass =
		'group relative flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors duration-200 ' +
		'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
		'aria-[current=page]:font-semibold ' +
		'after:absolute after:inset-x-2 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 ' +
		'after:rounded-full after:transition-transform after:duration-300 ' +
		'hover:after:scale-x-100 aria-[current=page]:after:scale-x-100 motion-reduce:after:transition-none';
	const linkClass = (colour: ColourId) =>
		`${baseClass} ${COLOURS[colour].link} ${COLOURS[colour].line}`;

	// A soft tick when a menu link is pressed (the Menu sounds setting)
	const tick = () => sound.play('menus', 'pop-small', 0.35);

	// Where you are in the member area, as a coloured chip such as "Make › Projects"
	const here = $derived.by(() => {
		if (signedIn !== true || !page.route.id?.startsWith('/(member)')) return undefined;
		const item = currentItem(NAV, page.route.id, page.url.searchParams.get('new'));
		const category = item ? categoryOf(item.id) : undefined;
		return item && category ? { item, category } : undefined;
	});

	// The colour of the ring round your avatar: your highest belt
	const beltHex = $derived(BELTS.find((belt) => belt.id === me?.belt)?.hex);
	// A new achievement is waiting to be revealed
	const news = $derived(celebration.queue.length > 0);

	// The icon next to a link lifts a little on hover
	const iconBase =
		'size-5 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0';
	const iconClass = (colour: ColourId) => `${iconBase} ${COLOURS[colour].text}`;

	// Highlights the section you're in, e.g. /courses/my-course highlights Courses
	const isActive = (href: string) =>
		href === '/'
			? page.url.pathname === '/'
			: page.url.pathname === href || page.url.pathname.startsWith(href + '/');

	// How the account links slide in. No movement if the computer asks for less motion.
	const slideIn = () => ({ y: -6, duration: prefersReducedMotion.current ? 0 : 250 });
</script>

<header class="shrink-0 border-b border-muted-foreground/30 bg-background">
	<nav aria-label="Main" class="mx-auto flex max-w-page flex-wrap items-center gap-x-6 gap-y-2 p-4">
		<a href={resolve('/(public)')} class="group mr-auto flex items-center gap-2 font-bold">
			<img
				src={roundel}
				alt=""
				width="32"
				height="32"
				class="transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[360deg] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-0"
			/>
			CarrickDojo Club
		</a>
		<ul class="flex flex-wrap gap-x-2">
			<li>
				<a
					href={resolve('/(public)/about')}
					aria-current={isActive('/about') ? 'page' : undefined}
					class={linkClass('club')}
					onclick={tick}
				>
					<Icon name="about" class={iconClass('club')} />
					About
				</a>
			</li>
			{#if learn}
				<li>
					<a
						href={resolve('/(public)/learn/[...slug]', { slug: '' })}
						aria-current={isActive('/learn') ? 'page' : undefined}
						class={linkClass('learn')}
						onclick={tick}
					>
						<Icon name="learn" class={iconClass('learn')} />
						Learn
					</a>
				</li>
			{/if}
			<li>
				<a
					href={resolve('/(public)/courses')}
					aria-current={isActive('/courses') ? 'page' : undefined}
					class={linkClass('learn')}
					onclick={tick}
				>
					<Icon name="courses" class={iconClass('learn')} />
					Courses
				</a>
			</li>
			<li>
				<a
					href={resolve('/(public)/contact')}
					aria-current={isActive('/contact') ? 'page' : undefined}
					class={linkClass('club')}
					onclick={tick}
				>
					<Icon name="contact" class={iconClass('club')} />
					Contact
				</a>
			</li>
		</ul>

		{#if here}
			{@const look = COLOURS[here.category.colour]}
			<p
				class="hidden items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold sm:inline-flex {look.soft} {look.text}"
			>
				<NavIcon name={here.category.icon} class="size-4" />
				{here.category.title}
				<span aria-hidden="true">›</span>
				<span class="sr-only">,</span>
				{here.item.title}
			</p>
		{/if}

		{#if accounts}
			<!-- Always the same height, so the bar doesn't jump when the links appear -->
			<div class="flex min-h-9 items-center gap-2">
				{#if signedIn === 'unknown'}
					<!-- Holds the place of the account link for a browser that was signed in last time -->
					<Skeleton
						class="member-chip h-9 w-36 rounded-md bg-foreground/10 motion-reduce:animate-none"
						aria-hidden="true"
					/>
				{/if}
				{#if signedIn === false}
					<a
						in:fly={slideIn()}
						href={resolve('/(public)/signin')}
						aria-current={isActive('/signin') ? 'page' : undefined}
						class={linkClass('me')}
						onclick={tick}
					>
						<Icon name="signin" class={iconClass('me')} />
						Sign in
					</a>
				{:else if signedIn === true}
					<a
						in:fly={slideIn()}
						href={resolve('/(member)/mise')}
						aria-current={page.url.pathname === '/mise' ? 'page' : undefined}
						aria-label={me ? `My profile (${me.nickname})` : undefined}
						class={linkClass('me')}
						onclick={tick}
					>
						{#if me}
							<!-- Your highest belt makes the ring round your avatar; a dot shows while a new
							     achievement is waiting to be revealed -->
							<span class="relative">
								<span
									class="block rounded-md p-0.5 ring-1 ring-foreground/20"
									style:background-color={beltHex}
								>
									<Avatar avatar={me.avatar} class="size-7" />
								</span>
								{#if news}
									<span
										class="absolute -top-1 -right-1 size-3 rounded-full bg-cat-me ring-2 ring-background"
										aria-hidden="true"
									></span>
									<span class="sr-only">A new achievement is waiting</span>
								{/if}
							</span>
							<span class="max-w-32 truncate">{me.nickname}</span>
						{:else}
							<Icon name="account" class={iconClass('me')} />
							My profile
						{/if}
					</a>
				{/if}
			</div>
		{/if}
	</nav>
	<RainbowStrip />
</header>
