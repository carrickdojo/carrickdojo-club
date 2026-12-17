<script lang="ts">
	// One button that switches to the other theme: a moon while the day theme is showing, a sun while
	// the night theme is. The tooltip says what it will do. The page is built before we know the
	// computer's setting, so until the page has loaded we show a plain "Switch theme".
	import { onMount } from 'svelte';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import FooterButton from '#lib/components/FooterButton.svelte';
	import { currentTheme, setTheme, type Theme } from '#lib/theme.ts';

	let theme = $state<Theme>();
	onMount(() => (theme = currentTheme()));

	const label = $derived(
		theme === 'night'
			? 'Switch to the day theme'
			: theme === 'day'
				? 'Switch to the night theme'
				: 'Switch theme'
	);

	function toggle() {
		const next: Theme = currentTheme() === 'night' ? 'day' : 'night';
		setTheme(next);
		theme = next;
	}
</script>

<FooterButton {label} onclick={toggle}>
	{#if theme === 'night'}
		<SunIcon class="size-5" />
	{:else}
		<MoonIcon class="size-5" />
	{/if}
</FooterButton>
