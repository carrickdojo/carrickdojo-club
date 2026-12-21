<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// A footer button that makes the whole browser window full screen (like pressing F11), and
	// back again. It is hidden where the browser can't do this (such as on an iPhone).
	import { onMount } from 'svelte';
	import FooterButton from '#lib/components/FooterButton.svelte';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';

	onMount(() => fullscreen.init());
</script>

{#if fullscreen.supported}
	<FooterButton
		label={fullscreen.on ? 'Leave full screen' : 'Full screen'}
		colour="learn"
		onclick={() => fullscreen.toggle()}
	>
		{#if fullscreen.on}
			<SetIcon name="minimize" class="size-5" />
		{:else}
			<SetIcon name="maximize" class="size-5" />
		{/if}
	</FooterButton>
{/if}
