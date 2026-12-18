<script lang="ts">
	// A footer button that makes the whole browser window full screen (like pressing F11), and
	// back again. It is hidden where the browser can't do this (such as on an iPhone).
	import { onMount } from 'svelte';
	import MaximizeIcon from '@lucide/svelte/icons/maximize';
	import MinimizeIcon from '@lucide/svelte/icons/minimize';
	import FooterButton from '#lib/components/FooterButton.svelte';
	import { fullscreen } from '#lib/fullscreen.svelte.ts';

	onMount(() => fullscreen.init());
</script>

{#if fullscreen.supported}
	<FooterButton
		label={fullscreen.on ? 'Leave full screen' : 'Full screen'}
		onclick={() => fullscreen.toggle()}
	>
		{#if fullscreen.on}
			<MinimizeIcon class="size-5" />
		{:else}
			<MaximizeIcon class="size-5" />
		{/if}
	</FooterButton>
{/if}
