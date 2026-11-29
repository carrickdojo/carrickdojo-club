<script lang="ts">
	// Shows the club charter. The text comes from src/content/charter/club-charter.md.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="Charter" image={data.image}>
	<data.content />
</ContentPage>
