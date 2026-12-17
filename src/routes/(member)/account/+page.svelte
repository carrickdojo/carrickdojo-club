<script lang="ts">
	// The account page: the signed-in person's name and email, a link to their profile, and a
	// sign-out button.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Your account | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-sm p-6">
	<h1 class="mb-4 text-3xl font-bold">Your account</h1>

	<dl class="mb-6 space-y-2">
		<div>
			<dt class="text-sm text-muted">Name</dt>
			<dd class="font-semibold">{data.user.name}</dd>
		</div>
		<div>
			<dt class="text-sm text-muted">Email</dt>
			<dd class="font-semibold">{data.user.email}</dd>
		</div>
	</dl>

	<p class="mb-6">
		<a href={resolve('/(member)/account/profile')} class="underline">Your profile</a>
	</p>

	<form method="POST" action="?/signout">
		<button
			type="submit"
			class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
		>
			Sign out
		</button>
	</form>
</div>
