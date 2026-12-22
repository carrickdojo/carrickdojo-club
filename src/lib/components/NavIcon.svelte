<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The pictures for the sidebar: one name from `IconKey` in nav.ts becomes a line icon. They are
	// decoration (the words beside them carry the meaning), so screen readers skip them. To add a
	// picture, add its name to `IconKey` and a line to `icons` here.
	import type { IconName } from '#lib/icons/lucide.ts';
	import type { IconKey } from '#lib/nav.ts';

	const icons: Record<IconKey, IconName> = {
		user: 'user',
		smile: 'smile',
		award: 'award',
		trophy: 'trophy',
		chart: 'chart-column',
		palette: 'palette',
		folder: 'folder',
		grid: 'grid-3x3',
		globe: 'globe',
		image: 'image',
		images: 'images',
		graduation: 'graduation-cap',
		keyboard: 'keyboard',
		terminal: 'terminal',
		book: 'book-open',
		calendar: 'calendar-days',
		medal: 'medal',
		inbox: 'inbox',
		presentation: 'presentation',
		users: 'users',
		scroll: 'scroll-text',
		shield: 'shield-check',
		compass: 'compass',
		clipboard: 'clipboard-check',
		send: 'send',
		clock: 'clock',
		volume: 'volume-2',
		lightbulb: 'lightbulb'
	};

	let { name, class: className = 'size-4' }: { name: IconKey; class?: string } = $props();
</script>

<SetIcon name={icons[name]} class={className} />
