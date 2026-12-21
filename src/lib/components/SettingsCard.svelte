<script lang="ts">
	// One section of the account settings page: a rounded card with a round coloured icon, a coloured
	// edge and a title, in the colours of the sidebar's categories (see COLOURS in nav.ts, which a
	// theme can change). `danger` makes it red, for deleting the account.
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { IconName } from '#lib/icons/lucide.ts';
	import type { Snippet } from 'svelte';

	let {
		title,
		icon,
		colour,
		danger = false,
		class: extra = '',
		children
	}: {
		title: string;
		icon: IconName;
		colour: ColourId;
		danger?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	const look = $derived(COLOURS[colour]);
</script>

<section
	class="rounded-2xl border-2 border-l-8 p-5 {danger
		? 'border-destructive bg-destructive/5'
		: `border-muted-foreground/30 ${look.edge} ${look.soft}`} {extra}"
>
	<h2 class="mb-3 flex items-center gap-3 text-xl font-bold {danger ? 'text-destructive' : ''}">
		<span
			class="flex size-10 shrink-0 items-center justify-center rounded-full {danger
				? 'bg-red-600 text-white'
				: look.dot}"
			aria-hidden="true"
		>
			<SetIcon name={icon} class="size-5" />
		</span>
		{title}
	</h2>
	{@render children()}
</section>
