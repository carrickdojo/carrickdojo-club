<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// A button in the pixel art tool that saves the picture as a new avatar. It saves a copy of the
	// last SAVED picture, so unsaved changes are not included: save first (the button says so).
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';

	// True if there are changes that are not saved yet
	let { dirty }: { dirty: boolean } = $props();

	let sending = $state(false);
	let message = $state('');
	let failed = $state(false);
</script>

<form
	method="POST"
	action="?/avatar"
	class="flex items-center gap-2"
	use:enhance={() => {
		sending = true;
		message = '';
		// Our own handling, so the page is not reloaded and the picture is not reset
		return ({ result }) => {
			sending = false;
			failed = result.type !== 'success';
			if (result.type === 'success') {
				message = 'Saved as an avatar.';
			} else if (result.type === 'failure' && typeof result.data?.avatarError === 'string') {
				message = result.data.avatarError;
			} else {
				message = 'Could not save the avatar. Please try again.';
			}
		};
	}}
>
	<button
		type="submit"
		disabled={sending || dirty}
		title={dirty ? 'Save your picture first' : 'Keep a copy of this picture as an avatar'}
		class="flex items-center gap-2 rounded border border-muted-foreground/50 px-3 py-2 font-semibold hover:border-primary disabled:opacity-50"
	>
		<SetIcon name="smile" class="size-5" />
		Save as avatar
	</button>
	{#if message}
		<span role="status" class={failed ? 'font-semibold text-destructive' : ''}>
			{message}
			{#if !failed}
				<a href={resolve('/(member)/avatar')} class="underline">Open the Avatar page</a>
			{/if}
		</span>
	{/if}
</form>
