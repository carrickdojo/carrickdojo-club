<script lang="ts">
	// The projector view: the project as big as the screen allows, with the member's nickname and
	// title, and one button to mark it as presented. Use the footer's Full screen button for the
	// whole window.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import SubmissionView from '#lib/components/SubmissionView.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let entry = $derived(data.submission);
</script>

<svelte:head>
	<title>{entry.title} | CarrickDojo Club</title>
</svelte:head>

<div class="flex h-full min-h-[32rem] w-full flex-col gap-3 p-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-3xl font-bold">{entry.title}</h1>
			<p class="text-lg text-muted-foreground">by {entry.owner?.nickname}</p>
		</div>
		<div class="flex items-center gap-3">
			<a
				href={resolve('/(member)/mentor/present')}
				class="rounded border border-muted-foreground/50 px-4 py-2 font-semibold hover:border-primary"
			>
				Back to the queue
			</a>
			{#if entry.status === 'pending'}
				<form method="POST" action="?/presented" use:enhance>
					<button
						class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
					>
						Mark as presented
					</button>
				</form>
			{/if}
		</div>
	</div>
	{#if form?.decideError}
		<p role="alert" class="font-semibold text-destructive">{form.decideError}</p>
	{/if}
	<SubmissionView
		pixel={data.pixel}
		code={data.code}
		class="min-h-[24rem] flex-1 rounded border border-muted-foreground/30"
	/>
</div>
