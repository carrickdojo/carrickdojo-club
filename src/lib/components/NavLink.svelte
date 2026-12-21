<script lang="ts">
	// A link to a sidebar item (see nav.ts). It works out the address from the item's route, so the
	// menu and the flyout both use it. Any other attributes (classes and so on) go on the link.
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import type { NavItem } from '#lib/nav.ts';
	import { sound } from '#lib/sound.svelte.ts';

	let {
		item,
		children,
		onclick,
		...rest
	}: { item: NavItem; children: Snippet } & Omit<HTMLAnchorAttributes, 'href'> = $props();

	// Every route in nav.ts has no parameters (the type says so) except the Learn guides, which take
	// an empty one. resolve() has a separate form for each route, so a route chosen by the data is
	// passed through one of them.
	const base = $derived(
		item.route === '/(public)/learn/[...slug]'
			? resolve('/(public)/learn/[...slug]', { slug: '' })
			: resolve(item.route as '/(public)')
	);
	const href = $derived(item.newKind ? `${base}?new=${item.newKind}` : base);
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- `href` is built from resolve() above -->
<a
	{href}
	{...rest}
	onclick={(event) => {
		sound.play('menus', 'pop-small', 0.35);
		onclick?.(event);
	}}
>
	{@render children()}
</a>
<!-- eslint-enable svelte/no-navigation-without-resolve -->
