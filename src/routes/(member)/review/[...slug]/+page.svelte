<script lang="ts">
	// The review screen for one page. The reviewer reads the page (on the site if it is published, on
	// GitHub otherwise), looks at what changed since the last review, then chooses an outcome.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const outcomes = [
		{ id: 'ok', label: 'Approve', hint: 'It is right and I changed nothing.' },
		{
			id: 'updated',
			label: 'Approve, after I fixed it',
			hint: 'I corrected it, and it is right now.'
		},
		{ id: 'needs-work', label: 'Needs work', hint: 'Not approved. Say what to fix.' }
	] as const;
	const outcomeWords = {
		ok: 'Approved',
		updated: 'Approved after fixes',
		'needs-work': 'Needs work'
	};

	// The address of a published page, which depends on the area it is in (as on the docs health page)
	const link = (item: { area: string; slug: string; name: string }) => {
		if (item.area === 'docs') return resolve('/(public)/docs/[...slug]', { slug: item.slug });
		if (item.area === 'safeguarding') {
			return resolve('/(public)/safeguarding/[slug]', { slug: item.name });
		}
		if (item.area === 'charter') return resolve('/(public)/charter');
		if (item.area === 'privacy') return resolve('/(public)/privacy');
		if (item.area === 'about') return resolve('/(public)/about');
		return resolve('/(public)');
	};

	const day = (date: Date) => new Date(date).toISOString().slice(0, 10);
	const linkClass = 'underline';
</script>

<svelte:head>
	<title>Review: {data.title} | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-6 p-6">
	<p><a href={resolve('/(member)/review')} class={linkClass}>Back to the queue</a></p>
	<h1 class="text-3xl font-bold">{data.title}</h1>

	<section>
		<h2 class="mb-2 text-xl font-bold">Read it</h2>
		<ul class="list-disc space-y-1 pl-6">
			{#if data.published}
				<li><a href={link(data)} class={linkClass}>The page on this site</a></li>
			{:else}
				<li>This page is not published, so its text is not on the live site.</li>
			{/if}
			{#if data.source}
				<li>
					<a href={data.source} rel="external noreferrer" class={linkClass}>The page on GitHub</a> (the
					text this review covers)
				</li>
				<li><a href={data.history} rel="external noreferrer" class={linkClass}>Its history</a></li>
				{#if data.compare}
					<li>
						<a href={data.compare} rel="external noreferrer" class={linkClass}>
							What changed since the last review
						</a>
					</li>
				{/if}
			{:else}
				<li>On a laptop there is no GitHub link. Read the page in `pnpm run dev`.</li>
			{/if}
		</ul>
	</section>

	<section>
		<h2 class="mb-2 text-xl font-bold">Your review</h2>
		{#if form?.saved}
			<p role="status" class="font-semibold">
				Saved. <a href={resolve('/(member)/review')} class={linkClass}>Back to the queue</a>
			</p>
		{:else}
			<form method="POST" action="?/review" class="space-y-3">
				<fieldset class="space-y-2">
					<legend class="sr-only">Outcome</legend>
					{#each outcomes as outcome (outcome.id)}
						<label class="flex items-start gap-2">
							<input
								type="radio"
								name="outcome"
								value={outcome.id}
								checked={form?.outcome === outcome.id}
								required
								class="mt-1"
							/>
							<span><span class="font-semibold">{outcome.label}.</span> {outcome.hint}</span>
						</label>
					{/each}
				</fieldset>
				<div class="space-y-1">
					<label for="note" class="block font-semibold">Note (needed if it needs work)</label>
					<textarea
						id="note"
						name="note"
						rows="3"
						maxlength="500"
						class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
						>{form?.note ?? ''}</textarea
					>
				</div>
				{#if form?.error}
					<p role="alert" class="text-sm font-semibold text-red-600">{form.error}</p>
				{/if}
				<button
					type="submit"
					class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
				>
					Save my review
				</button>
			</form>
		{/if}
	</section>

	<section>
		<h2 class="mb-2 text-xl font-bold">Earlier reviews</h2>
		{#if data.reviews.length === 0}
			<p>None yet.</p>
		{:else}
			<ul class="space-y-2">
				{#each data.reviews.toReversed() as review, index (index)}
					<li class="rounded border border-muted/30 p-3 text-sm">
						<span class="font-semibold">{outcomeWords[review.outcome]}</span>
						on {day(review.reviewedAt)}, as {review.role === 'mentor'
							? 'a mentor'
							: review.role === 'ninja'
								? 'a ninja'
								: 'the Safeguarding Officer'}.
						{#if review.current === false}
							<span class="font-semibold">The page has been edited since.</span>
						{/if}
						{#if review.note}
							<br />{review.note}
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
