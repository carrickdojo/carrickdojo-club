<script lang="ts">
	// The Images gallery. Lists show the small copy of each picture (a few KB), lazily, and the big
	// picture is only fetched when someone opens it. Search, groups and tags are plain links and a
	// plain form, so it works without scripts too.
	import { resolve } from '$app/paths';
	import { imageUrl, thumbUrl, type LibraryImage } from '#lib/images.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();

	// The settings part of an address ("?category=space&page=2") with some settings changed. The page
	// number goes back to 1 unless it is given.
	function query(change: Partial<Record<'q' | 'category' | 'tag' | 'page', string>>): string {
		const next: Record<string, string> = { ...data.search, page: '', ...change };
		const parts = Object.entries(next)
			.filter(([, value]) => value)
			.map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
		return parts.length > 0 ? `?${parts.join('&')}` : '';
	}

	let open = $state<LibraryImage | undefined>();
	let dialog = $state<HTMLDialogElement>();
	let copied = $state('');

	function show(image: LibraryImage): void {
		open = image;
		copied = '';
		dialog?.showModal();
	}

	async function copy(text: string, what: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(text);
			copied = `${what} copied.`;
		} catch {
			copied = 'Could not copy. Select the text and copy it yourself.';
		}
	}

	const chip = (active: boolean): string =>
		`rounded border px-3 py-1 text-sm font-semibold ${
			active ? 'border-primary bg-primary/20' : 'border-muted-foreground/40 hover:border-primary'
		}`;
	const filtering = $derived(Boolean(data.search.q || data.search.category || data.search.tag));
</script>

<svelte:head>
	<title>Images | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-5">
	<div>
		<h1 class="text-3xl font-bold">Images</h1>
		<p>
			Pictures you can use in your projects. In the web page tool, open <strong>Insert</strong> then
			<strong>Pictures</strong>. Looking for one that is not here? Ask a mentor.
		</p>
	</div>

	<form
		method="GET"
		action={resolve('/(member)/images')}
		role="search"
		class="flex flex-wrap gap-2"
	>
		<label for="q" class="sr-only">Search pictures</label>
		<input
			id="q"
			name="q"
			type="search"
			value={data.search.q}
			maxlength="60"
			placeholder="Search for a robot, a tree, space…"
			class="min-w-60 flex-1 rounded border border-muted-foreground/50 bg-background px-3 py-2"
		/>
		{#if data.search.category}
			<input type="hidden" name="category" value={data.search.category} />
		{/if}
		<button
			type="submit"
			class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
		>
			Search
		</button>
		{#if filtering}
			<a href={resolve('/(member)/images')} class="px-3 py-2 font-semibold text-primary underline">
				Clear
			</a>
		{/if}
	</form>

	<nav aria-label="Groups" class="flex flex-wrap gap-1">
		<a
			href="{resolve('/(member)/images')}{query({ category: '' })}"
			class={chip(!data.search.category)}
		>
			All
		</a>
		{#each data.categories as item (item.id)}
			{#if item.count > 0 || item.id === data.search.category}
				<a
					href="{resolve('/(member)/images')}{query({ category: item.id })}"
					class={chip(data.search.category === item.id)}
					aria-current={data.search.category === item.id ? 'true' : undefined}
				>
					{item.label} <span class="text-muted-foreground">{item.count}</span>
				</a>
			{/if}
		{/each}
	</nav>

	{#if data.tags.length > 0}
		<nav aria-label="Tags" class="flex flex-wrap gap-1 text-sm">
			{#each data.tags as item (item.tag)}
				<a
					href="{resolve('/(member)/images')}{query({
						tag: data.search.tag === item.tag ? '' : item.tag
					})}"
					class={chip(data.search.tag === item.tag)}
					aria-current={data.search.tag === item.tag ? 'true' : undefined}
				>
					#{item.tag}
				</a>
			{/each}
		</nav>
	{/if}

	<p role="status" class="text-sm text-muted-foreground">
		{data.total}
		{data.total === 1 ? 'picture' : 'pictures'}{filtering ? ' found' : ''}
	</p>

	{#if data.items.length === 0}
		<p class="rounded border border-muted-foreground/30 p-4">
			No pictures found. Try other words, or ask a mentor to find one for you.
		</p>
	{:else}
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
			{#each data.items as item (item.id)}
				<li>
					<button
						type="button"
						onclick={() => show(item)}
						class="group block w-full overflow-hidden rounded border border-muted-foreground/30 text-left hover:border-primary"
					>
						<span class="flex aspect-square items-center justify-center bg-white p-2">
							<img
								src={thumbUrl(item)}
								alt={item.alt}
								width={item.thumbWidth ?? item.width}
								height={item.thumbHeight ?? item.height}
								loading="lazy"
								decoding="async"
								class="max-h-full max-w-full object-contain"
							/>
						</span>
						<span class="block truncate p-2 text-sm font-semibold">{item.title}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if data.pages > 1}
		<nav aria-label="Pages" class="flex items-center justify-center gap-3">
			{#if data.page > 1}
				<a
					href="{resolve('/(member)/images')}{query({ page: String(data.page - 1) })}"
					class={chip(false)}
					rel="prev"
				>
					Previous
				</a>
			{/if}
			<span>Page {data.page} of {data.pages}</span>
			{#if data.page < data.pages}
				<a
					href="{resolve('/(member)/images')}{query({ page: String(data.page + 1) })}"
					class={chip(false)}
					rel="next"
				>
					Next
				</a>
			{/if}
		</nav>
	{/if}
</Page>

<dialog
	bind:this={dialog}
	aria-labelledby="picture-title"
	onclose={() => (open = undefined)}
	class="m-auto w-[min(40rem,92vw)] rounded border border-muted-foreground/40 bg-background p-5 text-foreground backdrop:bg-black/50"
>
	{#if open}
		<div class="space-y-3">
			<div class="flex items-start justify-between gap-3">
				<h2 id="picture-title" class="text-2xl font-bold">{open.title}</h2>
				<button
					type="button"
					onclick={() => dialog?.close()}
					class="rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary"
				>
					Close
				</button>
			</div>
			<!-- The full picture is only fetched now, when someone opens it -->
			<img
				src={imageUrl(open.file)}
				alt={open.alt}
				class="mx-auto max-h-[50vh] max-w-full rounded bg-white object-contain p-2"
			/>
			<p>{open.alt}</p>
			<p class="text-sm text-muted-foreground">
				{open.credit} · {open.licence}
			</p>
			<p class="flex flex-wrap gap-1 text-sm">
				{#each open.tags as tag (tag)}
					<a
						href="{resolve('/(member)/images')}{query({ tag, q: '', category: '' })}"
						onclick={() => dialog?.close()}
						class={chip(false)}
					>
						#{tag}
					</a>
				{/each}
			</p>
			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onclick={() => open && copy(imageUrl(open.file), 'Address')}
					class="rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary"
				>
					Copy address
				</button>
				<button
					type="button"
					onclick={() =>
						open && copy(`<img src="${imageUrl(open.file)}" alt="${open.alt}">`, 'HTML')}
					class="rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary"
				>
					Copy HTML
				</button>
				<span role="status" class="text-sm font-semibold">{copied}</span>
			</div>
		</div>
	{/if}
</dialog>
