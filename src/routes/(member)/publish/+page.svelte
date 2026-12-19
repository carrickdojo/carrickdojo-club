<script lang="ts">
	// The Publish screen, for the webmaster: where every page of the club's content stands. It shows
	// counts, the pages that are approved and ready to publish (each links to its Publish tab), the
	// approvals the review log does not have yet, and a table by area. It holds no page text and
	// nothing about members. Colours come from the theme.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import SendIcon from '@lucide/svelte/icons/send';
	import type { PageProps } from './$types';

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
		{ label: 'Ready to publish', value: data.ready.length, hint: 'Approved for the text as it is' },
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

<div class="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
	<header class="flex items-center gap-3">
		<SendIcon class="size-8 shrink-0 text-accent" aria-hidden="true" />
		<div>
			<h1 class="text-3xl font-bold">Publish</h1>
			<p class="text-muted">Where every page stands. Only the webmaster sees this screen.</p>
		</div>
	</header>

	<section aria-label="Counts">
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
			{#each tiles as tile (tile.label)}
				<li class="rounded-2xl border-2 border-fg/15 p-3">
					<p class="text-3xl font-bold">{tile.value}</p>
					<p class="font-semibold">{tile.label}</p>
					<p class="text-sm text-muted">{tile.hint}</p>
				</li>
			{/each}
		</ul>
		{#if data.deprecated > 0}
			<p class="mt-2 text-sm text-muted">
				{data.deprecated} retired {data.deprecated === 1 ? 'page is' : 'pages are'} not counted.
			</p>
		{/if}
	</section>

	<section aria-labelledby="ready-heading" class="space-y-3">
		<h2 id="ready-heading" class="text-xl font-bold">Ready to publish</h2>
		<p class="text-sm text-muted">
			Pages are published together, in one commit, so the site is built once. Tick the pages to
			publish. If any of them fails its checks, nothing is published.
		</p>
		{#if form?.result}
			<div
				role={form.result.ok ? 'status' : 'alert'}
				class="space-y-3 rounded-xl border-2 border-accent p-3"
			>
				<p class="font-semibold text-accent">
					{form.wrote ? 'Publish' : 'Check'}: {form.result.message}
				</p>
				{#if form.result.pages.length > 0}
					<ul class="space-y-2">
						{#each form.result.pages as check (check.slug)}
							<li class="flex items-start gap-2">
								{#if check.problems.length === 0}
									<CircleCheckIcon class="mt-0.5 size-5 shrink-0 text-accent" aria-label="Passes" />
								{:else}
									<CircleXIcon class="mt-0.5 size-5 shrink-0 text-accent" aria-label="Fails" />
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
			<p class="flex items-center gap-2 text-muted">
				<CircleCheckIcon class="size-5 text-accent" aria-hidden="true" /> Nothing is waiting to be published.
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
				<ul class="divide-y divide-muted/30 rounded-2xl border border-muted/30">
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
								<span class="block text-sm text-muted capitalize">{item.area}</span>
							</span>
							<a
								href="{link(item.slug)}?tab=publish"
								class="flex shrink-0 items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4"
							>
								Preview <ArrowRightIcon class="size-4" aria-hidden="true" />
							</a>
						</li>
					{/each}
				</ul>
				{#if !data.canCommit}
					<p class="text-sm text-muted">
						Checking and publishing are not set up on this site yet (they need the GitHub token).
					</p>
				{:else if running !== ''}
					<p role="status" class="font-semibold text-accent">
						{running === 'check' ? 'Checking' : 'Publishing'}: looking at each page, then GitHub.
						This can take up to a minute. Please wait.
					</p>
				{:else if selected.length > 0 && !confirming}
					<div class="flex flex-wrap items-center gap-3">
						<button
							type="submit"
							formaction="?/check"
							class="flex items-center gap-2 rounded-full border-2 border-accent px-5 py-2 font-semibold text-accent transition duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
						>
							<CircleCheckIcon class="size-5" aria-hidden="true" /> Check selected ({selected.length})
						</button>
						<button
							type="button"
							onclick={() => (confirming = true)}
							class="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-semibold text-bg transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
						>
							<SendIcon class="size-5" aria-hidden="true" /> Publish selected ({selected.length})
						</button>
					</div>
					<p class="text-sm text-muted">
						Check runs every check and reads GitHub, and writes nothing.
					</p>
				{:else if selected.length > 0}
					<div class="space-y-3 rounded-2xl border-2 border-accent p-4">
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
								class="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-semibold text-bg transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
							>
								<SendIcon class="size-5" aria-hidden="true" /> Yes, publish {chosen.length}
								{chosen.length === 1 ? 'page' : 'pages'}
							</button>
							<button
								type="button"
								onclick={() => (confirming = false)}
								class="font-semibold text-accent underline underline-offset-4"
							>
								Cancel
							</button>
						</div>
					</div>
				{/if}
			</form>
		{/if}
	</section>

	{#if data.pendingLog.length > 0}
		<section aria-labelledby="log-heading" class="space-y-3">
			<h2 id="log-heading" class="text-xl font-bold">Approvals not in the review log yet</h2>
			<p class="text-sm text-muted">
				These approvals are saved on the site, but the log in git (<code>reviews.md</code>) does not
				have them. Publishing a page adds its line. For the others, run
				<code>pnpm run reviews:export</code>
				from the project folder, which writes the log from the site's reviews, then commit it.
			</p>
			<ul class="divide-y divide-muted/30 rounded-2xl border border-muted/30">
				{#each data.pendingLog as item (item.slug)}
					<li>
						<a
							href={link(item.slug)}
							class="flex items-center justify-between gap-3 p-3 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
						>
							<span class="font-semibold">{item.title}</span>
							<span class="text-sm text-muted">approved {item.day}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section aria-labelledby="areas-heading" class="space-y-3">
		<h2 id="areas-heading" class="text-xl font-bold">By area</h2>
		<div class="overflow-x-auto rounded-2xl border border-muted/30">
			<table class="w-full text-left">
				<thead>
					<tr class="border-b border-muted/30 text-sm">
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
						<tr class="border-b border-muted/20 last:border-0">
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
</div>
