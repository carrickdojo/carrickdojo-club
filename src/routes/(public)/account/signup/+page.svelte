<script lang="ts">
	// The sign-up form. `form` holds the error message and what was typed if the last try failed.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign up | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-sm p-6">
	<h1 class="mb-4 text-3xl font-bold">Sign up</h1>

	<form method="POST" class="space-y-4">
		<div class="space-y-1">
			<label for="name" class="block font-semibold">Your name</label>
			<input
				id="name"
				name="name"
				type="text"
				required
				maxlength="100"
				autocomplete="name"
				value={form?.name ?? ''}
				class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
			/>
		</div>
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
				minlength="8"
				maxlength="128"
				autocomplete="new-password"
				aria-describedby="password-help"
				class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
			/>
			<p id="password-help" class="text-sm text-muted">At least 8 characters.</p>
		</div>
		{#if form?.error}
			<p role="alert" class="text-sm font-semibold text-accent">{form.error}</p>
		{/if}
		<button
			type="submit"
			class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
		>
			Sign up
		</button>
	</form>

	<p class="mt-6 text-sm">
		Already have an account?
		<a href={resolve('/(public)/account/signin')} class="underline">Sign in</a>
	</p>
</div>
