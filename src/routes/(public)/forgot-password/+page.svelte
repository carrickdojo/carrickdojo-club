<script lang="ts">
	// Asks for the email address, then says that a link has been sent (if there is an account).
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Forgot your password? | CarrickDojo Club</title>
</svelte:head>

<Page width="narrow">
	<h1 class="mb-4 text-3xl font-bold">Forgot your password?</h1>

	{#if form?.sent}
		<p role="status" class="mb-4 font-semibold">
			If that email has an account, we have sent a link to choose a new password. It works for one
			hour. Check your spam folder too.
		</p>
	{:else}
		<p class="mb-4">Give the email you signed up with and we will send you a link.</p>
		<form method="POST" class="space-y-4">
			<div class="space-y-1">
				<label for="email" class="block font-semibold">Email</label>
				<input
					id="email"
					name="email"
					type="email"
					required
					autocomplete="email"
					value={form?.email ?? ''}
					class="w-full rounded border border-muted-foreground/50 bg-background px-3 py-2"
				/>
			</div>
			{#if form?.error}
				<p role="alert" class="text-sm font-semibold text-primary">{form.error}</p>
			{/if}
			<button
				type="submit"
				class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
			>
				Send me a link
			</button>
		</form>
	{/if}

	<p class="mt-6 text-sm">
		<a href={resolve('/(public)/signin')} class="underline">Back to sign in</a>
	</p>
</Page>
