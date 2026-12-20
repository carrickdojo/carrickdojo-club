<script lang="ts">
	// Shows /learn (the landing page) or one Learn page. The text is chosen by +page.ts from the
	// address.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import Landing from '../Landing.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#if data.page}
	<ContentPage page={data.page} sectionTitle="Learn" image={data.image}>
		<data.content />
	</ContentPage>
{:else}
	<Landing />
{/if}
