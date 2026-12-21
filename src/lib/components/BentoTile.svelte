<script lang="ts">
	// One tile of the account settings "bento box": a round coloured icon, a title and a line saying
	// what is set now. A tile either opens a panel on the same page (it is a button, and says so to
	// screen readers with aria-expanded) or goes to another page (it is a link). `danger` is for
	// deleting the account. Tiles are the colours of the sidebar's categories (see COLOURS in nav.ts).
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { IconName } from '#lib/icons/lucide.ts';
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import type { Snippet } from 'svelte';

	let {
		title,
		icon,
		colour,
		summary,
		active = false,
		href,
		controls,
		onclick,
		danger = false,
		class: extra = '',
		children
	}: {
		title: string;
		icon: IconName;
		colour: ColourId;
		summary: string;
		active?: boolean;
		href?: string;
		controls?: string;
		onclick?: () => void;
		danger?: boolean;
		class?: string;
		children?: Snippet;
	} = $props();

	const look = $derived(COLOURS[colour]);
	const tile = $derived(
		`group flex h-full w-full flex-col gap-3 rounded-2xl border-2 border-l-8 p-4 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
			danger
				? 'border-destructive bg-destructive/5'
				: `${look.edge} ${look.soft} ${active ? 'border-primary' : 'border-muted-foreground/30'}`
		} ${extra}`
	);
</script>

{#snippet body()}
	<span class="flex items-center gap-3">
		<span
			class="flex size-11 shrink-0 items-center justify-center rounded-full {danger
				? 'bg-red-600 text-white'
				: look.dot}"
			aria-hidden="true"
		>
			<SetIcon name={icon} class="size-6" />
		</span>
		<span class="min-w-0 flex-1">
			<span class="block text-lg font-bold {danger ? 'text-destructive' : ''}">{title}</span>
			<span class="block text-sm text-muted-foreground">{summary}</span>
		</span>
		<SetIcon
			name={href ? 'arrow-right' : active ? 'chevron-up' : 'chevron-down'}
			class="size-5 shrink-0 text-muted-foreground"
		/>
	</span>
	{#if children}{@render children()}{/if}
{/snippet}

{#if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the page passes an address it already made with resolve() -->
	<a {href} class={tile}>{@render body()}</a>
{:else}
	<button
		type="button"
		class={tile}
		aria-expanded={active}
		aria-controls={controls}
		onclick={() => onclick?.()}
	>
		{@render body()}
	</button>
{/if}
