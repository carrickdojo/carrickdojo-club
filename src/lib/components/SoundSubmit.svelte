<script lang="ts">
	// Under a sound effect project: share the sound with the club's sound library. Only the last saved
	// version is sent, so Save first. A reviewer looks at it before anyone else can see it. This
	// shows where the sound stands, and lets the member withdraw it.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { CREDIT_CHOICES, type CreditChoice } from '#lib/credit.ts';
	import { licenseInfo } from '#lib/projects.ts';
	import {
		LIBRARY_MAX_SECONDS,
		SOUND_LICENCES,
		STATUS_WORDS,
		type MySubmission
	} from '#lib/sound-library.ts';

	let {
		submission,
		credit,
		message
	}: {
		submission: MySubmission | null;
		// The credit this project uses now (its own choice, or the member's default)
		credit: CreditChoice;
		message?: string;
	} = $props();

	// The sound can be sent again if it was sent back, turned down or withdrawn
	const open = $derived(
		!submission || ['changes', 'rejected', 'withdrawn'].includes(submission.status)
	);
	// A chosen licence and credit start from the project's own
	// svelte-ignore state_referenced_locally
	let picked = $state<CreditChoice>(credit);
	let licence = $state<string>(SOUND_LICENCES[0]);

	const fieldClass = 'rounded border border-muted-foreground/50 bg-background px-2 py-1.5';
</script>

<section
	aria-labelledby="share-sound"
	class="space-y-3 rounded-xl border border-muted-foreground/30 p-4"
>
	<h2 id="share-sound" class="text-lg font-bold">Share with the club</h2>

	{#if message}
		<p role="alert" class="rounded border-2 border-destructive p-2">{message}</p>
	{/if}

	{#if submission}
		<p role="status" class="rounded bg-muted p-2">
			<strong>{STATUS_WORDS[submission.status]}.</strong>
			{#if submission.status === 'pending'}
				A reviewer will listen to it soon.
			{:else if submission.status === 'approved'}
				Everyone in the club can use it now. Find it in the
				<a href={resolve('/(member)/sound-library')} class="underline">sound library</a>.
			{/if}
			{#if submission.note}
				<br /><strong>Note from the reviewer:</strong>
				{submission.note}
			{/if}
		</p>
		{#if submission.status === 'pending' || submission.status === 'approved'}
			<form method="post" action="?/withdrawSound" use:enhance class="space-y-1">
				<input type="hidden" name="id" value={submission.id} />
				<button
					type="submit"
					class="rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary"
				>
					{submission.status === 'pending' ? 'Withdraw it' : 'Stop sharing it as mine'}
				</button>
				<p class="text-sm text-muted-foreground">
					{#if submission.status === 'pending'}
						It goes away and nobody sees it.
					{:else}
						The sound stays in the library, because its {licenseInfo(submission.licence).label} licence
						lets other people keep using it. It stops being yours, and shows "by a ninja".
					{/if}
				</p>
			</form>
		{/if}
	{/if}

	{#if open}
		<p class="max-w-prose text-sm">
			Made a sound you like? Share it so other ninjas can use it in their web pages. It must be
			{LIBRARY_MAX_SECONDS} seconds or less. <strong>Save your sound first.</strong> A reviewer listens
			to it, and tells you if it needs a change.
		</p>
		<form method="post" action="?/submitSound" use:enhance class="flex flex-wrap items-end gap-3">
			<div>
				<label for="sound-licence" class="block text-sm font-semibold">Licence</label>
				<select id="sound-licence" name="licence" bind:value={licence} class={fieldClass}>
					{#each SOUND_LICENCES as id (id)}
						<option value={id}>{licenseInfo(id).label}</option>
					{/each}
				</select>
			</div>
			<div>
				<label for="sound-credit" class="block text-sm font-semibold">Credit</label>
				<select id="sound-credit" name="credit" bind:value={picked} class={fieldClass}>
					{#each CREDIT_CHOICES as choice (choice.id)}
						<option value={choice.id}>{choice.label}</option>
					{/each}
				</select>
			</div>
			<button
				type="submit"
				class="rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90"
			>
				Submit to the library
			</button>
		</form>
		<p class="text-sm text-muted-foreground">
			A licence says what other people may do with your sound. CC0 lets anyone use it, with no
			credit needed. CC BY lets anyone use it if they say it is yours. These two are the first
			choices: the club will add more.
		</p>
	{/if}
</section>
