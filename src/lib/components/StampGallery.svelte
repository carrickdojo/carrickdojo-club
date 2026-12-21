<script lang="ts">
	// The stamp gallery: categories along the top and a grid of small pictures below. Picking one
	// calls `onpick`. It knows nothing about the pixel art tool, so any part of the site can show it
	// with its own categories (see `src/lib/stamps.ts` for the types). `extra` is an optional last
	// tab with anything else in it, such as the avatar builder.
	import type { Snippet } from 'svelte';
	import StampThumb from '#lib/components/StampThumb.svelte';
	import { helpAttrs } from '#lib/help.svelte.ts';
	import type { Stamp, StampCategory } from '#lib/stamps.ts';

	let {
		categories,
		onpick,
		tint = '#000000',
		extra,
		help = ''
	}: {
		categories: StampCategory[];
		onpick: (stamp: Stamp) => void;
		// The colour to show stamps that take the colour being drawn with
		tint?: string;
		extra?: { label: string; content: Snippet };
		// What to say in the help line when help mode is on
		help?: string;
	} = $props();

	let chosen = $state('');
	let active = $derived(
		chosen === 'extra' && extra
			? 'extra'
			: (categories.find((item) => item.id === chosen)?.id ?? categories[0]?.id ?? '')
	);
	let category = $derived(categories.find((item) => item.id === active));

	const tabClass = (on: boolean): string =>
		`rounded border px-2 py-1 text-sm font-semibold transition-colors ${
			on
				? 'border-primary bg-primary/20 text-primary'
				: 'border-muted-foreground/40 hover:border-primary'
		}`;
</script>

<section class="space-y-2" aria-label="Stamps" {...helpAttrs(help)}>
	<h2 class="text-sm font-bold tracking-wide uppercase">Stamps</h2>
	<div class="flex flex-wrap gap-1" role="tablist" aria-label="Stamp categories">
		{#each categories as item (item.id)}
			<button
				type="button"
				role="tab"
				aria-selected={active === item.id}
				class={tabClass(active === item.id)}
				onclick={() => (chosen = item.id)}
			>
				{item.label}
			</button>
		{/each}
		{#if extra}
			<button
				type="button"
				role="tab"
				aria-selected={active === 'extra'}
				class={tabClass(active === 'extra')}
				onclick={() => (chosen = 'extra')}
			>
				{extra.label}
			</button>
		{/if}
	</div>
	{#if active === 'extra' && extra}
		{@render extra.content()}
	{:else if category}
		<ul class="grid grid-cols-3 gap-1.5">
			{#each category.stamps as stamp (stamp.id)}
				<li>
					<button
						type="button"
						class="group flex w-full flex-col items-center gap-0.5 rounded border border-muted-foreground/30 p-1 transition hover:scale-105 hover:border-primary focus-visible:border-primary motion-reduce:transition-none motion-reduce:hover:scale-100"
						aria-label="Stamp: {stamp.label}"
						onclick={() => onpick(stamp)}
					>
						<StampThumb {stamp} {tint} size={56} />
						<span class="w-full truncate text-center text-xs">{stamp.label}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</section>
