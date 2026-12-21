<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The Publish screen, for the webmaster: where every page of the club's content stands. It shows
	// counts, everything ready to publish in one list (pages, and review log lines for live pages;
	// each links to its Publish tab), and a table by area. It holds no page text and
	// nothing about members. Colours come from the theme.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// The pages ticked for publishing, and whether the "are you sure" panel is open
	let selected = $state<string[]>([]);
	let confirming = $state(false);
	// Which job is running ('' when none), so the screen says so and the buttons can't be pressed twice
	let running = $state<'' | 'check' | 'publish'>('');
	const chosen = $derived(data.ready.filter((item) => selected.includes(item.slug)));

	// The counts at the top, each with a short plain explanation
	const tiles = $derived([
		{ label: 'Pages', value: data.total, hint: 'All pages, not counting retired ones' },
		{ label: 'Live', value: data.live, hint: 'Published on the site' },
		{ label: 'Not live', value: data.unpublished, hint: 'Not published yet' },
		{
			label: 'Ready to publish',
			value: data.ready.length,
			hint: 'Pages and review log lines to commit'
		},
		{ label: 'Not reviewed yet', value: data.never, hint: 'No review counts yet' },
		{ label: 'Needs work', value: data.needsWork, hint: 'The latest review says so' },
		{ label: 'Edited since review', value: data.edited, hint: 'The text changed after approval' },
		{ label: 'Overdue', value: data.overdue, hint: 'Due for a new review' },
		{ label: 'Due soon', value: data.dueSoon, hint: 'Within 30 days' },
		{ label: 'Open drafts', value: data.drafts, hint: 'Edits waiting to be published' }
	]);
	const link = (slug: string) => resolve('/(member)/review/[...slug]', { slug });
</script>

<svelte:head>
	<title>Publish | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-8">
	<header class="flex items-center gap-3">
		<SetIcon name="send" class="size-8 shrink-0 text-primary" />
		<div>
			<h1 class="text-3xl font-bold">Publish</h1>
			<p class="text-muted-foreground">
				Where every page stands. Only the webmaster sees this screen.
			</p>
		</div>
	</header>

	<section aria-label="Counts">
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
			{#each tiles as tile (tile.label)}
				<li class="rounded-2xl border-2 border-foreground/15 p-3">
					<p class="text-3xl font-bold">{tile.value}</p>
					<p class="font-semibold">{tile.label}</p>
					<p class="text-sm text-muted-foreground">{tile.hint}</p>
				</li>
			{/each}
		</ul>
		{#if data.deprecated > 0}
			<p class="mt-2 text-sm text-muted-foreground">
				{data.deprecated} retired {data.deprecated === 1 ? 'page is' : 'pages are'} not counted.
			</p>
		{/if}
	</section>

	<section aria-labelledby="ready-heading" class="space-y-3">
		<h2 id="ready-heading" class="text-xl font-bold">Ready to publish</h2>
		<p class="text-sm text-muted-foreground">
			Everything here goes into one commit, so the site is built once: pages, and review log lines
			for pages that are already live. Tick what to publish. If any item fails its checks, nothing
			is published.
		</p>
		{#if form?.result}
			<div
				role={form.result.ok ? 'status' : 'alert'}
				class="space-y-3 rounded-xl border-2 border-primary p-3"
			>
				<p class="font-semibold text-primary">
					{form.wrote ? 'Publish' : 'Check'}: {form.result.message}
				</p>
				{#if form.result.pages.length > 0}
					<ul class="space-y-2">
						{#each form.result.pages as check (check.slug)}
							<li class="flex items-start gap-2">
								{#if check.problems.length === 0}
									<SetIcon
										name="circle-check"
										class="mt-0.5 size-5 shrink-0 text-primary"
										aria-label="Passes"
									/>
								{:else}
									<SetIcon
										name="circle-x"
										class="mt-0.5 size-5 shrink-0 text-primary"
										aria-label="Fails"
									/>
								{/if}
								<span>
									<span class="font-semibold">{check.title}</span>
									{#each check.problems as problem (problem)}
										<span class="block text-sm">{problem}</span>
									{/each}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
				{#if form.result.commitUrl}
					<p>
						They go live when Vercel has deployed the commit, and until then they may still be
						listed here.
						<a
							href={form.result.commitUrl}
							rel="external noreferrer"
							class="underline underline-offset-4"
						>
							The commit on GitHub
						</a>
					</p>
				{/if}
			</div>
		{/if}
		{#if data.ready.length === 0}
			<p class="flex items-center gap-2 text-muted-foreground">
				<SetIcon name="circle-check" class="size-5 text-primary" /> Nothing is waiting to be published.
			</p>
		{:else}
			<form
				method="POST"
				action="?/publish"
				class="space-y-3"
				use:enhance={({ action }) => {
					running = action.search.includes('check') ? 'check' : 'publish';
					return async ({ update, result }) => {
						await update({ reset: false });
						running = '';
						confirming = false;
						// Only a real publish clears the ticks. A check keeps them.
						if (result.type === 'success' && result.data?.wrote === true) selected = [];
					};
				}}
			>
				<label class="flex items-center gap-3 px-3 font-semibold">
					<input
						type="checkbox"
						class="size-5 accent-accent"
						checked={selected.length === data.ready.length}
						onchange={(event) =>
							(selected = event.currentTarget.checked ? data.ready.map((item) => item.slug) : [])}
					/>
					Select all ({data.ready.length})
				</label>
				<ul
					class="divide-y divide-muted-foreground/30 rounded-2xl border border-muted-foreground/30"
				>
					{#each data.ready as item (item.slug)}
						<li class="flex items-center gap-3 p-3">
							<input
								type="checkbox"
								name="page"
								value={item.slug}
								bind:group={selected}
								class="size-5 shrink-0 accent-accent"
								aria-label="Publish {item.title}"
							/>
							<span class="min-w-0 flex-1">
								<span class="block font-semibold">{item.title}</span>
								<span class="block text-sm text-muted-foreground">
									<span class="capitalize">{item.area}</span>
									· {item.adds === 'log'
										? 'Review log line only'
										: item.adds === 'page-and-log'
											? 'Page and review log line'
											: 'Page'}
								</span>
							</span>
							<a
								href="{link(item.slug)}?tab=publish"
								class="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary underline underline-offset-4"
							>
								Preview <SetIcon name="arrow-right" class="size-4" />
							</a>
						</li>
					{/each}
				</ul>
				{#if !data.canCommit}
					<p class="text-sm text-muted-foreground">
						Checking and publishing are not set up on this site yet (they need the GitHub token).
					</p>
				{:else if running !== ''}
					<p role="status" class="font-semibold text-primary">
						{running === 'check' ? 'Checking' : 'Publishing'}: looking at each page, then GitHub.
						This can take up to a minute. Please wait.
					</p>
				{:else if selected.length > 0 && !confirming}
					<div class="flex flex-wrap items-center gap-3">
						<button
							type="submit"
							formaction="?/check"
							class="flex items-center gap-2 rounded-full border-2 border-primary px-5 py-2 font-semibold text-primary transition duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
						>
							<SetIcon name="circle-check" class="size-5" /> Check selected ({selected.length})
						</button>
						<button
							type="button"
							onclick={() => (confirming = true)}
							class="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
						>
							<SetIcon name="send" class="size-5" /> Publish selected ({selected.length})
						</button>
					</div>
					<p class="text-sm text-muted-foreground">
						Check runs every check and reads GitHub, and writes nothing.
					</p>
				{:else if selected.length > 0}
					<div class="space-y-3 rounded-2xl border-2 border-primary p-4">
						<p class="font-semibold">
							This makes one commit to the main branch with {chosen.length}
							{chosen.length === 1 ? 'page' : 'pages'}:
						</p>
						<ul class="list-disc space-y-1 pl-5">
							{#each chosen as item (item.slug)}
								<li>{item.title}</li>
							{/each}
						</ul>
						<div class="flex flex-wrap items-center gap-4">
							<button
								type="submit"
								class="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
							>
								<SetIcon name="send" class="size-5" /> Yes, publish {chosen.length}
								{chosen.length === 1 ? 'page' : 'pages'}
							</button>
							<button
								type="button"
								onclick={() => (confirming = false)}
								class="font-semibold text-primary underline underline-offset-4"
							>
								Cancel
							</button>
						</div>
					</div>
				{/if}
			</form>
		{/if}
	</section>

	<section aria-labelledby="areas-heading" class="space-y-3">
		<h2 id="areas-heading" class="text-xl font-bold">By area</h2>
		<div class="overflow-x-auto rounded-2xl border border-muted-foreground/30">
			<table class="w-full text-left">
				<thead>
					<tr class="border-b border-muted-foreground/30 text-sm">
						<th scope="col" class="p-3">Area</th>
						<th scope="col" class="p-3">Pages</th>
						<th scope="col" class="p-3">Live</th>
						<th scope="col" class="p-3">Not live</th>
						<th scope="col" class="p-3">Ready</th>
						<th scope="col" class="p-3">Need a review</th>
					</tr>
				</thead>
				<tbody>
					{#each data.areas as row (row.area)}
						<tr class="border-b border-muted-foreground/20 last:border-0">
							<th scope="row" class="p-3 font-semibold capitalize">{row.area}</th>
							<td class="p-3">{row.total}</td>
							<td class="p-3">{row.live}</td>
							<td class="p-3">{row.unpublished}</td>
							<td class="p-3">{row.ready}</td>
							<td class="p-3">{row.waiting}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</Page>
