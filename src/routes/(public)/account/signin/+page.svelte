<script lang="ts">
	// The email sign-in form. `form` holds the error message and the email if the last try failed.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in with email | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-sm p-6">
	<h1 class="mb-4 text-3xl font-bold">Sign in with email</h1>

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
				class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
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
				class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
			/>
		</div>
		{#if form?.error}
			<p role="alert" class="text-sm font-semibold text-accent">{form.error}</p>
		{/if}
		<button
			type="submit"
			class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
		>
			Sign in
		</button>
	</form>

	<p class="mt-6 text-sm">
		No account yet?
		<a href={resolve('/(public)/account/signup')} class="underline">Sign up</a>
	</p>
</div>
