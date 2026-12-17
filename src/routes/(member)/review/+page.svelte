<script lang="ts">
	// The review queue. It lists the pages that need a review, most urgent first, and links to the
	// screen where it is reviewed.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The words for each reason a page is in the queue
	const reasons = {
		never: 'Not reviewed yet',
		'needs-work': 'Needs work',
		edited: 'Edited since its last review',
		overdue: 'Overdue',
		'due-soon': 'Due soon'
	} as const;
</script>

<svelte:head>
	<title>Review queue | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl p-6">
	<h1 class="mb-2 text-3xl font-bold">Review queue</h1>
	<p class="mb-4">
		Pages you can review, most urgent first. A page edited after its last review needs a new one.
	</p>

	{#if data.pending.length > 0}
		<section class="mb-6">
			<h2 class="mb-2 text-xl font-bold">Approved, waiting for the next rebuild</h2>
			<p class="mb-2 text-sm">
				These are approved here, but the site's review log doesn't have them yet. They count once
				the webmaster exports the reviews and the site is rebuilt.
			</p>
			<ul class="space-y-1">
				{#each data.pending as item (item.slug)}
					<li>{item.title} · approved {item.reviewedOn}</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.items.length === 0}
		<p class="font-semibold">Nothing to review. Every page you can review is up to date.</p>
	{:else}
		<ul class="space-y-2">
			{#each data.items as item (item.slug)}
				<li class="rounded border border-muted/30 p-3">
					<a
						href={resolve('/(member)/review/[...slug]', { slug: item.slug })}
						class="font-semibold underline"
					>
						{item.title}
					</a>
					<p class="text-sm">
						{reasons[item.state]}
						{#if item.reviewedOn}
							· last reviewed {item.reviewedOn}
						{/if}
						{#if !item.published}
							· not published
						{/if}
						· approver: {item.approver === 'mentor' ? 'mentor' : 'Safeguarding Officer'}
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</div>
