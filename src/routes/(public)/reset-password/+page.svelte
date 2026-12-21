<script lang="ts">
	// Choose a new password. The link's token is kept in a hidden field and sent with the form.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// The token that counts: the one the last try sent back, or the one in the address
	let token = $derived(form?.token ?? data.token);
	let unusable = $derived(data.invalid || !token);
	const fieldClass = 'w-full rounded border border-muted-foreground/50 bg-background px-3 py-2';
</script>

<svelte:head>
	<title>Choose a new password | CarrickDojo Club</title>
	<!-- The address holds a secret token, so it must not be passed on to other sites -->
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<Page width="narrow">
	<h1 class="mb-4 text-3xl font-bold">Choose a new password</h1>

	{#if unusable}
		<p role="alert" class="mb-4 font-semibold">
			{form?.error ?? 'This link has expired or was already used. Please ask for a new one.'}
		</p>
		<p>
			<a href={resolve('/(public)/forgot-password')} class="underline">Send me a new link</a>
		</p>
	{:else}
		<form method="POST" class="space-y-4">
			<input type="hidden" name="token" value={token} />
			<div class="space-y-1">
				<label for="password" class="block font-semibold">New password</label>
				<input
					id="password"
					name="password"
					type="password"
					required
					minlength="8"
					maxlength="128"
					autocomplete="new-password"
					class={fieldClass}
				/>
			</div>
			<div class="space-y-1">
				<label for="again" class="block font-semibold">The same again</label>
				<input
					id="again"
					name="again"
					type="password"
					required
					maxlength="128"
					autocomplete="new-password"
					class={fieldClass}
				/>
			</div>
			{#if form?.error}
				<p role="alert" class="text-sm font-semibold text-primary">{form.error}</p>
			{/if}
			<button
				type="submit"
				class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
			>
				Change my password
			</button>
		</form>
	{/if}
</Page>
