<script lang="ts">
	// Shows the Privacy page. The text comes from src/content/privacy/site-privacy.md.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="Privacy" image={data.image}>
	<data.content />
</ContentPage>
