<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The review queue. It lists the pages that need a review, most urgent first, as cards you can
	// filter by why they are waiting, and links to the screen where each is reviewed. Colours come
	// from the theme, so it works by day and by night.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();

	// The words and the icon for each reason a page is in the queue
	const reasons = {
		never: { label: 'Not reviewed yet', icon: 'file-plus' },
		'needs-work': { label: 'Needs work', icon: 'file-warning' },
		edited: { label: 'Edited since its last review', icon: 'pencil' },
		overdue: { label: 'Overdue', icon: 'alarm-clock' },
		'due-soon': { label: 'Due soon', icon: 'calendar-clock' }
	} as const;
	type Reason = keyof typeof reasons;

	// The filter: one reason, or everything
	let filter = $state<Reason | 'all'>('all');
	let shown = $derived(
		filter === 'all' ? data.items : data.items.filter((item) => item.state === filter)
	);
	// How many pages wait for each reason, so a chip only shows if it has something in it
	let counts = $derived(
		(Object.keys(reasons) as Reason[])
			.map((id) => ({ id, count: data.items.filter((item) => item.state === id).length }))
			.filter((entry) => entry.count > 0)
	);

	const chip =
		'flex items-center gap-1.5 rounded-full border border-muted-foreground/50 px-3 py-1 text-sm transition duration-150 hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-semibold motion-reduce:transition-none';
</script>

<svelte:head>
	<title>Review queue | CarrickDojo Club</title>
</svelte:head>

<Page>
	<header class="mb-4 flex items-center gap-3">
		<SetIcon name="clipboard-check" class="size-8 shrink-0 text-primary" />
		<div>
			<h1 class="text-3xl font-bold">Review queue</h1>
			<p class="text-muted-foreground">
				{#if data.items.length > 0}
					{data.items.length}
					{data.items.length === 1 ? 'page needs' : 'pages need'} a review, most urgent first. A page
					edited after its last review needs a new one.
				{:else}
					Every page you can review is up to date.
				{/if}
			</p>
		</div>
	</header>

	{#if data.items.length === 0}
		<div class="pop flex items-center gap-3 rounded-3xl border-2 border-foreground/15 p-6">
			<SetIcon name="circle-check" class="size-10 shrink-0 text-primary" />
			<p class="text-lg font-semibold">Nothing to review. Well done.</p>
		</div>
	{:else}
		<div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by reason">
			<button
				type="button"
				class={chip}
				aria-pressed={filter === 'all'}
				onclick={() => (filter = 'all')}
			>
				All <span class="text-muted-foreground">{data.items.length}</span>
			</button>
			{#each counts as entry (entry.id)}
				<button
					type="button"
					class={chip}
					aria-pressed={filter === entry.id}
					onclick={() => (filter = entry.id)}
				>
					<SetIcon name={reasons[entry.id].icon} class="size-4 text-primary" />
					{reasons[entry.id].label}
					<span class="text-muted-foreground">{entry.count}</span>
				</button>
			{/each}
		</div>

		<ul class="grid gap-3 sm:grid-cols-2">
			{#each shown as item, index (item.slug)}
				<li class="card" style:--n={Math.min(index, 8)}>
					<a
						href={resolve('/(member)/review/[...slug]', { slug: item.slug })}
						class="group flex h-full flex-col gap-2 rounded-2xl border-2 border-foreground/15 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
					>
						<span class="flex items-start gap-3">
							<span
								class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
							>
								<SetIcon name={reasons[item.state].icon} class="size-5" />
							</span>
							<span>
								<span class="block font-semibold">{item.title}</span>
								<span class="block text-sm text-muted-foreground">{reasons[item.state].label}</span>
							</span>
						</span>
						<span class="flex flex-wrap gap-1.5 text-xs">
							{#if item.reviewedOn}
								<span class="rounded-full border border-muted-foreground/40 px-2 py-0.5">
									Last reviewed {item.reviewedOn}
								</span>
							{/if}
							{#if !item.published}
								<span
									class="flex items-center gap-1 rounded-full border border-muted-foreground/40 px-2 py-0.5"
								>
									<SetIcon name="eye-off" class="size-3" /> Not published
								</span>
							{/if}
							<span
								class="flex items-center gap-1 rounded-full border border-muted-foreground/40 px-2 py-0.5"
							>
								{#if item.approver === 'mentor'}
									<SetIcon name="users" class="size-3" /> Mentor approves
								{:else if item.approver === 'translator'}
									<SetIcon name="languages" class="size-3" /> Translator approves
								{:else}
									<SetIcon name="shield-check" class="size-3" /> Safeguarding Officer approves
								{/if}
							</span>
						</span>
						<span class="mt-auto pt-1 font-semibold text-primary">
							Review
							<SetIcon
								name="arrow-right"
								class="inline size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
							/>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	{#if data.pending.length > 0}
		<details class="group mt-6 rounded-2xl border border-muted-foreground/40 p-4">
			<summary
				class="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold"
			>
				Approved, waiting for the next rebuild ({data.pending.length})
				<SetIcon
					name="chevron-down"
					class="size-5 shrink-0 text-primary transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
				/>
			</summary>
			<p class="mt-2 text-sm text-muted-foreground">
				These are approved here, but the site's review log doesn't have them yet. They count once
				the webmaster exports the reviews and the site is rebuilt.
			</p>
			<ul class="mt-2 space-y-1 text-sm">
				{#each data.pending as item (item.slug)}
					<li class="flex items-center gap-2">
						<SetIcon name="circle-check" class="size-4 shrink-0 text-primary" />
						{item.title} · approved {item.reviewedOn}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</Page>

<style>
	/* The cards rise in one after another */
	.card {
		animation: rise 0.4s ease-out both;
		animation-delay: calc(var(--n) * 60ms);
	}
	.pop {
		animation: rise 0.5s ease-out both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.75rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card,
		.pop {
			animation: none;
		}
	}
</style>
