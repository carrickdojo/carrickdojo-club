<script lang="ts">
	// The picture picker for the web page tool: a search box, groups along the top and a card for
	// each picture, showing its small copy (so the list loads fast). It knows nothing about the
	// editor, it only calls `oninsert` with the picture and the size the member picked.
	import { thumbUrl, type LibraryImage, type PictureSize } from '#lib/images.ts';

	let {
		oninsert,
		images,
		categories
	}: {
		oninsert: (image: LibraryImage, size: PictureSize) => void;
		images: LibraryImage[];
		categories: { id: string; label: string }[];
	} = $props();

	// '' means every group
	let category = $state('');
	let query = $state('');
	let added = $state<string | undefined>();

	// Every word typed must be in the title, the alt text or a tag
	let shown = $derived.by(() => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean);
		return images.filter(
			(item) =>
				(!category || item.category === category) &&
				words.every((word) =>
					[item.title, item.alt, ...item.tags].some((text) => text.toLowerCase().includes(word))
				)
		);
	});

	const buttonClass =
		'rounded bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground hover:opacity-90';
	const quietClass =
		'rounded border border-muted-foreground/50 px-3 py-1 text-sm font-semibold hover:border-primary';
</script>

<label for="picture-search" class="sr-only">Search pictures</label>
<input
	id="picture-search"
	type="search"
	bind:value={query}
	placeholder="Search: robot, space, tree…"
	class="mb-3 w-full rounded border border-muted-foreground/50 bg-background px-3 py-1.5"
/>

<div role="tablist" aria-label="Picture groups" class="mb-3 flex flex-wrap gap-1">
	{#each [{ id: '', label: 'All' }, ...categories] as item (item.id)}
		<button
			type="button"
			role="tab"
			aria-selected={category === item.id}
			class="rounded border px-3 py-1 text-sm font-semibold {category === item.id
				? 'border-primary bg-primary/20'
				: 'border-muted-foreground/40 hover:border-primary'}"
			onclick={() => (category = item.id)}
		>
			{item.label}
		</button>
	{/each}
</div>

{#if shown.length === 0}
	<p class="text-sm">No pictures match. Try other words.</p>
{/if}

<ul class="grid grid-cols-2 gap-3">
	{#each shown as item (item.id)}
		<li class="flex flex-col gap-2 rounded border border-muted-foreground/30 p-3">
			<img
				src={thumbUrl(item)}
				alt={item.alt}
				width={item.thumbWidth ?? item.width}
				height={item.thumbHeight ?? item.height}
				loading="lazy"
				decoding="async"
				class="mx-auto h-24 w-24 rounded bg-white object-contain p-1"
			/>
			<div class="flex-1">
				<h3 class="font-bold">{item.title}</h3>
				<p class="text-xs text-muted-foreground">{item.credit} · {item.licence}</p>
			</div>
			<div class="flex gap-2">
				<button
					type="button"
					class={buttonClass}
					onclick={() => {
						oninsert(item, 'small');
						added = item.id;
					}}
				>
					Insert
				</button>
				<button
					type="button"
					class={quietClass}
					onclick={() => {
						oninsert(item, 'large');
						added = item.id;
					}}
				>
					Insert large
				</button>
			</div>
			{#if added === item.id}
				<p role="status" class="text-sm font-semibold">Added to the HTML box.</p>
			{/if}
		</li>
	{/each}
</ul>
