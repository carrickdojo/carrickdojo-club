<script lang="ts">
	// The menu bar across the top of every page: About, Learn, Courses and Contact (the logo goes home). The current section is marked with
	// aria-current, which highlights it and tells screen readers where the reader is. When email
	// accounts are on, the right-hand side offers Sign in and Sign up, or Account once signed in.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { motion } from '#lib/motion.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { celebration } from '#lib/celebration.svelte.ts';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { AvatarConfig } from '#lib/avatar.ts';

	// Are email accounts switched on, and does Learn have a page to show? The layout tells us (see
	// src/routes/+layout.server.ts).
	let { accounts, learn }: { accounts: boolean; learn: boolean } = $props();

	// Is someone signed in? 'unknown' until the site answers. We show nothing while it is unknown,
	// so a signed-in person never sees "Sign in" flash up first.
	let signedIn = $state<boolean | 'unknown'>('unknown');

	// The nickname and avatar to show once signed in (until they arrive, the link just says so)
	let me = $state<{ nickname: string; avatar: AvatarConfig }>();

	// Most pages are built in advance, so they can't know who is looking. After the page loads we
	// ask the site, and the answer comes from the sign-in cookie. If the answer doesn't come, the
	// account links just stay hidden.
	$effect(() => {
		if (!accounts) return;
		const controller = new AbortController();
		fetch(resolve('/api/session'), { signal: controller.signal })
			.then((response) => (response.ok ? response.json() : null))
			.then(
				(
					answer: {
						signedIn: boolean;
						nickname?: string;
						avatar?: AvatarConfig;
						motion?: unknown;
						sound?: unknown;
					} | null
				) => {
					if (!answer) return;
					signedIn = answer.signedIn;
					if (answer.motion) motion.set(answer.motion);
					if (answer.sound) sound.set(answer.sound);
					if (answer.signedIn) celebration.enable();
					if (answer.nickname && answer.avatar) {
						me = { nickname: answer.nickname, avatar: answer.avatar };
					}
				}
			)
			.catch(() => {});
		// If the header goes away before the answer arrives, stop waiting
		return () => controller.abort();
	});

	// Tailwind classes shared by every menu link. `group` lets the icon react when you point at the
	// link. The ::after line under the words grows from the left on hover and stays for the current
	// page. motion-reduce turns the movement off for people who asked their computer for less.
	const linkClass =
		'group relative flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors duration-200 ' +
		'hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
		'aria-[current=page]:font-semibold aria-[current=page]:text-accent ' +
		'after:absolute after:inset-x-2 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 ' +
		'after:rounded-full after:bg-accent after:transition-transform after:duration-300 ' +
		'hover:after:scale-x-100 aria-[current=page]:after:scale-x-100 motion-reduce:after:transition-none';

	// The icon next to a link lifts a little on hover
	const iconClass =
		'size-5 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0';

	// Highlights the section you're in, e.g. /courses/my-course highlights Courses
	const isActive = (href: string) =>
		href === '/'
			? page.url.pathname === '/'
			: page.url.pathname === href || page.url.pathname.startsWith(href + '/');

	// How the account links slide in. No movement if the computer asks for less motion.
	const slideIn = () => ({ y: -6, duration: prefersReducedMotion.current ? 0 : 250 });
</script>

<header class="shrink-0 border-b border-muted/30 bg-bg">
	<nav aria-label="Main" class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 p-4">
		<a href={resolve('/(public)')} class="group mr-auto flex items-center gap-2 font-bold">
			<img
				src={roundel}
				alt=""
				width="32"
				height="32"
				class="transition-transform duration-500 group-hover:rotate-[360deg] motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
			/>
			CarrickDojo Club
		</a>
		<ul class="flex flex-wrap gap-x-2">
			<li>
				<a
					href={resolve('/(public)/about')}
					aria-current={isActive('/about') ? 'page' : undefined}
					class={linkClass}
				>
					<Icon name="about" class={iconClass} />
					About
				</a>
			</li>
			{#if learn}
				<li>
					<a
						href={resolve('/(public)/learn/[...slug]', { slug: '' })}
						aria-current={isActive('/learn') ? 'page' : undefined}
						class={linkClass}
					>
						<Icon name="learn" class={iconClass} />
						Learn
					</a>
				</li>
			{/if}
			<li>
				<a
					href={resolve('/(public)/courses')}
					aria-current={isActive('/courses') ? 'page' : undefined}
					class={linkClass}
				>
					<Icon name="courses" class={iconClass} />
					Courses
				</a>
			</li>
			<li>
				<a
					href={resolve('/(public)/contact')}
					aria-current={isActive('/contact') ? 'page' : undefined}
					class={linkClass}
				>
					<Icon name="contact" class={iconClass} />
					Contact
				</a>
			</li>
		</ul>

		{#if accounts}
			<!-- Always the same height, so the bar doesn't jump when the links appear -->
			<div class="flex min-h-9 items-center gap-2">
				{#if signedIn === false}
					<a
						in:fly={slideIn()}
						href={resolve('/(public)/signin')}
						aria-current={isActive('/signin') ? 'page' : undefined}
						class={linkClass}
					>
						<Icon name="signin" class={iconClass} />
						Sign in
					</a>
				{:else if signedIn === true}
					<a
						in:fly={slideIn()}
						href={resolve('/(member)/mise')}
						aria-current={page.url.pathname === '/mise' ? 'page' : undefined}
						aria-label={me ? `My profile (${me.nickname})` : undefined}
						class={linkClass}
					>
						{#if me}
							<Avatar avatar={me.avatar} class="size-7" />
							<span class="max-w-32 truncate">{me.nickname}</span>
						{:else}
							<Icon name="account" class={iconClass} />
							My profile
						{/if}
					</a>
				{/if}
			</div>
		{/if}
	</nav>
</header>
