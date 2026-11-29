<script lang="ts">
	// Shows one safeguarding page. The text is chosen by +page.ts from the address.
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="Safeguarding" image={data.image}>
	<data.content />
</ContentPage>
