<script lang="ts">
	// The belts page: the eight belts and which ones you hold. More will go here, such as what each
	// belt asks of you.
	import { resolve } from '$app/paths';
	import BeltShelf from '#lib/components/BeltShelf.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Belts | CarrickDojo Club</title>
</svelte:head>

<Page>
	<h1 class="mb-4 text-3xl font-bold">Belts</h1>
	<BeltShelf belts={data.belts} />
	<p class="mt-6 text-sm">
		<a href={resolve('/(member)/mise')} class="underline">Back to your profile</a>
	</p>
</Page>
