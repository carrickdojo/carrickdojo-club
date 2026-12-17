<script lang="ts">
	// Shows "How we handle data". The text comes from src/content/home/our-approach-to-data.md.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="Welcome" image={data.image}>
	<data.content />
</ContentPage>
