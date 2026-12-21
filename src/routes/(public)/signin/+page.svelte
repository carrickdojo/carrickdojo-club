<script lang="ts">
	// The email sign-in form. `form` holds the error message and the email if the last try failed.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in with email | CarrickDojo Club</title>
</svelte:head>

<Page width="narrow">
	<h1 class="mb-4 text-3xl font-bold">Sign in with email</h1>

	{#if data.reset}
		<p role="status" class="mb-4 font-semibold">
			Your password is changed. Sign in with the new one.
		</p>
	{/if}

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
		<div class="space-y-1">
			<label for="password" class="block font-semibold">Password</label>
			<input
				id="password"
				name="password"
				type="password"
				required
				maxlength="128"
				autocomplete="current-password"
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
			Sign in
		</button>
	</form>

	<p class="mt-6 text-sm">
		<a href={resolve('/(public)/forgot-password')} class="underline">Forgot your password?</a>
	</p>
</Page>
