<script lang="ts">
	// The typing practice page. The tool itself is TypingPractice.svelte.
	import { resolve } from '$app/paths';
	import TypingPractice from '#lib/components/TypingPractice.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Typing | CarrickDojo Club</title>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">Typing</h1>
	<p class="mb-4 text-sm">
		<a href={resolve('/(member)/typing/stats')} class="underline">Your typing stats</a>
	</p>
	<TypingPractice {form} />
</Page>
