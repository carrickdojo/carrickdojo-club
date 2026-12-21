<script lang="ts">
	// The Save button and its message, shared by every tool. It sends `value` (the tool's content,
	// as text) to the page's `save` action, and tells the tool when that worked, so the tool knows
	// there is nothing unsaved. The page is not reloaded. A tool can call `save()` for Ctrl+S.
	import { enhance } from '$app/forms';

	let {
		value,
		dirty,
		onsaved
	}: {
		// What to save: the tool's content as JSON text
		value: string;
		// True if there are changes that are not saved
		dirty: boolean;
		// Called after a successful save, with the text that was saved
		onsaved: (value: string) => void;
	} = $props();

	let formElement = $state<HTMLFormElement>();
	let saving = $state(false);
	let message = $state('');
	let failed = $state(false);

	export function save(): void {
		if (!saving) formElement?.requestSubmit();
	}

	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-5 py-2 font-semibold hover:border-primary';
</script>

<form
	bind:this={formElement}
	method="POST"
	action="?/save"
	use:enhance={({ formData }) => {
		saving = true;
		message = '';
		const raw = formData.get('data');
		const sent = typeof raw === 'string' ? raw : '';
		// Our own handling, so the page is not reloaded and the tool is not reset
		return ({ result }) => {
			saving = false;
			failed = result.type !== 'success';
			if (result.type === 'success') {
				onsaved(sent);
				message = 'Saved.';
			} else if (result.type === 'failure' && typeof result.data?.saveError === 'string') {
				message = result.data.saveError;
			} else {
				message = 'Could not save. Please try again.';
			}
		};
	}}
>
	<input type="hidden" name="data" {value} />
	<button type="submit" class={quietButtonClass} disabled={saving}>
		{saving ? 'Saving…' : 'Save'}
	</button>
</form>
<span role="status" class={failed ? 'font-semibold text-destructive' : ''}>
	{#if message}{message}{:else if dirty}Not saved yet{/if}
</span>
