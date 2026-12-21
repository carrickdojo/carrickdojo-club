<script lang="ts">
	// The snippet gallery for the web page tool: categories along the top, and a card for each
	// snippet with a still preview (scripts off, no network). A snippet is added to the code that is
	// there. An example replaces the whole page, and asks first. It knows nothing about the editor,
	// it only calls `oninsert` and `onreplace`.
	import { page } from '$app/state';
	import { localFonts } from '#lib/fonts.ts';
	import { IMAGE_HOST } from '#lib/images.ts';
	import { findSnippet, SNIPPET_CATEGORIES, SNIPPETS, type Snippet } from '#lib/snippets.ts';

	let {
		oninsert,
		onreplace
	}: {
		oninsert: (snippet: Snippet) => void;
		onreplace: (snippet: Snippet) => void;
	} = $props();

	let category = $state(SNIPPET_CATEGORIES[0]?.id ?? '');
	let shown = $derived(SNIPPETS.filter((item) => item.category === category));
	// The example waiting for "Yes, replace it"
	let asking = $state<string | undefined>();
	let added = $state<string | undefined>();

	// A still preview: the policy blocks everything but the snippet's own style
	function preview(item: Snippet): string {
		// What it needs (our colour names, say) is drawn too, so the preview looks right
		const needed = item.needs ? findSnippet(item.needs)?.css : '';
		const css = localFonts(
			(needed ? needed + '\n' : '') + (item.css ?? ''),
			page.url.origin
		).replace(/<\/style/gi, '');
		const html = (item.html ?? '').replace(/<script[\s\S]*?(<\/script>|$)/gi, '');
		return (
			"<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; font-src " +
			page.url.origin +
			'; img-src data: ' +
			IMAGE_HOST +
			'">' +
			`<style>body{font-family:sans-serif;margin:0.5rem;zoom:0.7}${css}</style>${html}`
		);
	}

	const buttonClass =
		'rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary';
</script>

<div role="tablist" aria-label="Snippet categories" class="mb-3 flex flex-wrap gap-1">
	{#each SNIPPET_CATEGORIES as item (item.id)}
		<button
			type="button"
			role="tab"
			aria-selected={category === item.id}
			class="rounded border px-3 py-1 text-sm font-semibold {category === item.id
				? 'border-primary bg-primary/20'
				: 'border-muted-foreground/40 hover:border-primary'}"
			onclick={() => {
				category = item.id;
				asking = undefined;
			}}
		>
			{item.label}
		</button>
	{/each}
</div>

<ul class="space-y-3">
	{#each shown as item (item.id)}
		<li class="rounded border border-muted-foreground/30 p-3">
			<div class="mb-2 flex items-start justify-between gap-3">
				<div>
					<h3 class="font-bold">{item.title}</h3>
					<p class="text-sm text-muted-foreground">{item.description}</p>
				</div>
				{#if item.kind === 'example'}
					{#if asking === item.id}
						<span class="flex shrink-0 items-center gap-2 text-sm">
							<span class="font-semibold">Replace everything?</span>
							<button
								type="button"
								class={buttonClass}
								onclick={() => {
									onreplace(item);
									asking = undefined;
								}}
							>
								Yes
							</button>
							<button type="button" class={quietButtonClass} onclick={() => (asking = undefined)}>
								No
							</button>
						</span>
					{:else}
						<button type="button" class={quietButtonClass} onclick={() => (asking = item.id)}>
							Start from this
						</button>
					{/if}
				{:else}
					<button
						type="button"
						class={buttonClass}
						onclick={() => {
							oninsert(item);
							added = item.id;
						}}
					>
						Insert
					</button>
				{/if}
			</div>
			{#if item.html}
				<iframe
					title="Preview of {item.title}"
					sandbox=""
					srcdoc={preview(item)}
					loading="lazy"
					tabindex="-1"
					class="pointer-events-none h-28 w-full rounded border border-muted-foreground/20 bg-white"
				></iframe>
			{:else}
				<p class="rounded bg-muted-foreground/10 p-2 font-mono text-xs whitespace-pre-wrap">
					{(item.css ?? item.js ?? '').split('\n').slice(0, 6).join('\n')}
				</p>
			{/if}
			{#if item.credit || item.needs}
				<p class="mt-1 text-xs text-muted-foreground">
					{item.credit ?? ''}
					{#if item.needs}
						{item.credit ? ' · ' : ''}Also adds “{findSnippet(item.needs)?.title}” if your CSS
						doesn't have it.
					{/if}
				</p>
			{/if}
			{#if added === item.id}
				<p role="status" class="mt-1 text-sm font-semibold">
					Added to the {item.html ? 'HTML' : item.css ? 'CSS' : 'JavaScript'} box{item.html &&
					(item.css || item.js)
						? ' and the others'
						: ''}.
				</p>
			{/if}
		</li>
	{/each}
</ul>
