<script lang="ts">
	// Holds the place of the sidebar (a rail of round grey buttons) while the site is asked who is
	// signed in. It only shows when this browser was signed in last time (see `.member-rail` in
	// layout.css), so the page doesn't jump when the real sidebar arrives. Not read out: it is
	// decoration.
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
</script>

<div
	class="member-rail shrink-0 flex-col items-center gap-3 border-r border-muted-foreground/30 py-3"
	aria-hidden="true"
>
	{#each [0, 1, 2, 3, 4, 5, 6] as slot (slot)}
		<Skeleton class="size-9 shrink-0 rounded-full bg-foreground/10 motion-reduce:animate-none" />
	{/each}
</div>
