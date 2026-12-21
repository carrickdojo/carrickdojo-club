<script lang="ts">
	// A thin strip in the six category colours (Me, Make, Learn, Sessions, Mentor and Club), under the
	// header and above the footer. It is only decoration, so screen readers skip it. The colours are
	// the `cat-*` theme tokens, so a theme changes it too.
	let { class: className = '' }: { class?: string } = $props();
</script>

<div class="flex h-1 w-full {className}" aria-hidden="true">
	<span class="flex-1 bg-cat-me"></span>
	<span class="flex-1 bg-cat-make"></span>
	<span class="flex-1 bg-cat-learn"></span>
	<span class="flex-1 bg-cat-sessions"></span>
	<span class="flex-1 bg-cat-mentor"></span>
	<span class="flex-1 bg-cat-club"></span>
</div>
