<script lang="ts">
	// Shows the About page. The text comes from src/content/about/about-the-club.md.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="About" image={data.image}>
	<data.content />
</ContentPage>
