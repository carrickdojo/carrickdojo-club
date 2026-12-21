<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// One button that switches to the other theme: a moon while the day theme is showing, a sun while
	// the night theme is. The tooltip says what it will do. The page is built before we know the
	// computer's setting, so until the page has loaded we show a plain "Switch theme".
	import { onMount } from 'svelte';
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

<FooterButton {label} colour="sessions" onclick={toggle}>
	{#if theme === 'night'}
		<SetIcon name="sun" class="size-5" />
	{:else}
		<SetIcon name="moon" class="size-5" />
	{/if}
</FooterButton>
