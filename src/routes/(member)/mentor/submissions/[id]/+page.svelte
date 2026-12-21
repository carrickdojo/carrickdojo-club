<script lang="ts">
	// A handed-in project: look at it, then approve it or send it back
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import SubmissionView from '#lib/components/SubmissionView.svelte';
	import { ACHIEVEMENTS } from '#lib/achievements.ts';
	import { BELTS } from '#lib/belts.ts';
	import { NOTE_MAX } from '#lib/submissions.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();
	let entry = $derived(data.submission);
	let own = $derived(entry.owner?.id === data.me);
	let wanted = $derived(
		entry.target === 'belt'
			? `the ${BELTS.find((belt) => belt.id === entry.targetId)?.label} belt`
			: (ACHIEVEMENTS.find((a) => a.id === entry.targetId)?.title ?? 'an achievement')
	);
</script>

<svelte:head>
	<title>{entry.title} | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-4">
	<p>
		<a href={resolve('/(member)/mentor/submissions')} class="text-primary underline">
			Back to handed in
		</a>
	</p>
	<h1 class="text-3xl font-bold">{entry.title}</h1>
	<p>
		By <strong>{entry.owner?.nickname}</strong>, for <strong>{wanted}</strong>.
		{#if entry.note}
			<span class="block">They say: {entry.note}</span>
		{/if}
	</p>
	<SubmissionView
		pixel={data.pixel}
		code={data.code}
		class="h-[28rem] rounded border border-muted-foreground/30"
	/>

	{#if entry.status !== 'pending'}
		<p class="font-semibold">This one has been decided.</p>
	{:else if own}
		<p class="font-semibold">This is your own project. Another mentor needs to decide it.</p>
	{:else}
		<form method="POST" use:enhance class="space-y-3">
			<div class="space-y-1">
				<label for="comment" class="block font-semibold">A comment for them (optional)</label>
				<textarea
					id="comment"
					name="comment"
					rows="2"
					maxlength={NOTE_MAX}
					class="w-full rounded border border-muted-foreground/50 bg-background px-3 py-2"
				></textarea>
			</div>
			{#if form?.decideError}
				<p role="alert" class="font-semibold text-destructive">{form.decideError}</p>
			{/if}
			<div class="flex gap-3">
				<button
					formaction="?/approve"
					class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
				>
					Approve and give {wanted}
				</button>
				<button
					formaction="?/changes"
					class="rounded border border-muted-foreground/50 px-5 py-2 font-semibold hover:border-primary"
				>
					Send back
				</button>
			</div>
		</form>
	{/if}
</Page>
