<script lang="ts">
	// One icon, drawn in the icon set the member chose at My look (Lucide for everyone else). Use this
	// instead of importing an icon from @lucide/svelte: `name` is the icon's Lucide name (the list is
	// in src/lib/icons/lucide.ts). Icons are decoration (the words beside them carry the meaning), so
	// screen readers skip them unless you pass your own `aria-label`. `set` shows one particular set,
	// which only the Look page needs.
	import { icons } from '#lib/icons.svelte.ts';
	import { LUCIDE, type IconName } from '#lib/icons/lucide.ts';
	import type { IconSetId } from '#lib/look.ts';

	type Props = { name: IconName; set?: IconSetId; class?: string; 'aria-label'?: string };
	let { name, set, class: className = 'size-5', 'aria-label': label }: Props = $props();

	const shown = $derived(set ?? icons.set);
	const Lucide = $derived(LUCIDE[name]);
	const Phosphor = $derived(shown === 'phosphor' ? icons.phosphor?.[name] : undefined);
	const pixel = $derived(shown === 'pixel' ? icons.pixel?.[name] : undefined);
	const hidden = $derived(label ? undefined : true);
</script>

{#if Phosphor}
	<Phosphor size={24} class={className} aria-hidden={hidden} aria-label={label} />
{:else if pixel}
	<svg
		viewBox="0 0 24 24"
		width="24"
		height="24"
		fill="currentColor"
		class={className}
		aria-hidden={hidden}
		aria-label={label}
		role={label ? 'img' : undefined}
	>
		<path d={pixel} />
	</svg>
{:else}
	<Lucide class={className} aria-hidden={hidden} aria-label={label} />
{/if}
