<script lang="ts">
	// One section of the account settings page: a rounded card with a round coloured icon, a coloured
	// edge and a title, in the colours of the sidebar's categories (see COLOURS in nav.ts, which a
	// theme can change). `danger` makes it red, for deleting the account.
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import type { Component, Snippet } from 'svelte';

	let {
		title,
		icon: Icon,
		colour,
		danger = false,
		class: extra = '',
		children
	}: {
		title: string;
		icon: Component<{ class?: string }>;
		colour: ColourId;
		danger?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	const look = $derived(COLOURS[colour]);
</script>

<section
	class="rounded-2xl border-2 border-l-8 p-5 {danger
		? 'border-red-600 bg-red-600/5'
		: `border-muted/30 ${look.edge} ${look.soft}`} {extra}"
>
	<h2 class="mb-3 flex items-center gap-3 text-xl font-bold {danger ? 'text-red-600' : ''}">
		<span
			class="flex size-10 shrink-0 items-center justify-center rounded-full {danger
				? 'bg-red-600 text-white'
				: look.dot}"
			aria-hidden="true"
		>
			<Icon class="size-5" />
		</span>
		{title}
	</h2>
	{@render children()}
</section>
