<script lang="ts">
	// The avatar parts panel for the pixel art tool: tabs (body, face, hat and so on), a grid of
	// choices in each, a body colour, Randomise, and "Use these". The parts and the way they are put
	// together are in `src/lib/pixel-parts.ts`. "Use these" hands the finished picture to the editor,
	// which draws it onto the picture so it can be undone.
	import AwardIcon from '@lucide/svelte/icons/award';
	import GlassesIcon from '@lucide/svelte/icons/glasses';
	import HardHatIcon from '@lucide/svelte/icons/hard-hat';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LockIcon from '@lucide/svelte/icons/lock';
	import LockOpenIcon from '@lucide/svelte/icons/lock-open';
	import ShuffleIcon from '@lucide/svelte/icons/shuffle';
	import SmileIcon from '@lucide/svelte/icons/smile';
	import UserIcon from '@lucide/svelte/icons/user';
	import WrenchIcon from '@lucide/svelte/icons/wrench';
	import PartThumb from '#lib/components/PartThumb.svelte';
	import { helpAttrs } from '#lib/help.svelte.ts';
	import { HELP } from '#lib/pixel-help.ts';
	import {
		BODY_COLOURS,
		CHOICES,
		composeAvatar,
		DEFAULT_SELECTION,
		randomSelection,
		TABS,
		type Selection,
		type TabId
	} from '#lib/pixel-parts.ts';

	let { onuse }: { onuse: (result: { palette: string[]; pixels: Uint8Array }) => void } = $props();

	const icons = {
		body: UserIcon,
		face: SmileIcon,
		hat: HardHatIcon,
		worn: GlassesIcon,
		held: WrenchIcon,
		belt: AwardIcon,
		backdrop: ImageIcon
	} as const;

	let selection = $state<Selection>({ ...DEFAULT_SELECTION });
	let tab = $state<TabId>('body');
	// Tabs that Randomise leaves alone
	let locked = $state<string[]>([]);

	const choose = (id: string): void => {
		selection = { ...selection, [tab]: id };
	};

	const toggleLock = (): void => {
		locked = locked.includes(tab) ? locked.filter((item) => item !== tab) : [...locked, tab];
	};

	const randomise = (): void => {
		selection = randomSelection(selection, new Set(locked));
	};
</script>

<section class="space-y-2" aria-label="Avatar parts">
	<h2 class="text-sm font-bold tracking-wide uppercase">Avatar parts</h2>
	<div class="flex flex-wrap gap-1" role="tablist" aria-label="Kinds of part">
		{#each TABS as item (item.id)}
			{@const Icon = icons[item.id]}
			<button
				type="button"
				role="tab"
				aria-selected={tab === item.id}
				aria-label={item.label}
				title={item.label}
				class="flex size-9 items-center justify-center rounded border {tab === item.id
					? 'border-accent bg-accent/20 text-accent'
					: 'border-muted/40 hover:border-accent'}"
				onclick={() => (tab = item.id)}
				{...helpAttrs(HELP.partTab)}
			>
				<Icon class="size-5" />
			</button>
		{/each}
	</div>

	<div class="flex items-center justify-between gap-2">
		<span class="text-sm font-semibold">{TABS.find((item) => item.id === tab)?.label}</span>
		<button
			type="button"
			class="flex items-center gap-1 rounded border px-2 py-1 text-sm {locked.includes(tab)
				? 'border-accent text-accent'
				: 'border-muted/40'}"
			aria-pressed={locked.includes(tab)}
			onclick={toggleLock}
			{...helpAttrs(HELP.partLock)}
		>
			{#if locked.includes(tab)}
				<LockIcon class="size-4" /> Kept
			{:else}
				<LockOpenIcon class="size-4" /> Keep
			{/if}
		</button>
	</div>

	<div class="grid grid-cols-3 gap-1" role="group" aria-label="Choices">
		{#each CHOICES[tab] as choice (choice.id)}
			<button
				type="button"
				class="flex flex-col items-center gap-0.5 rounded border p-0.5 text-xs {selection[tab] ===
				choice.id
					? 'border-accent bg-accent/10'
					: 'border-muted/40 hover:border-accent'}"
				aria-pressed={selection[tab] === choice.id}
				aria-label={choice.label}
				onclick={() => choose(choice.id)}
				{...helpAttrs(HELP.partChoice)}
			>
				<PartThumb selection={{ ...selection, [tab]: choice.id }} size={52} />
				<span class="w-full truncate text-center">{choice.label}</span>
			</button>
		{/each}
	</div>

	{#if tab === 'body'}
		<div class="flex flex-wrap gap-1" role="group" aria-label="Body colour">
			{#each BODY_COLOURS as item (item.id)}
				<button
					type="button"
					class="size-6 rounded border-2 {selection.colour === item.id
						? 'border-accent'
						: 'border-muted/50'}"
					style:background-color={item.colour}
					aria-label={item.label}
					aria-pressed={selection.colour === item.id}
					onclick={() => (selection = { ...selection, colour: item.id })}
					{...helpAttrs(HELP.partColour)}
				></button>
			{/each}
		</div>
	{/if}

	<div class="flex gap-2">
		<button
			type="button"
			class="flex flex-1 items-center justify-center gap-1 rounded border border-muted/50 px-2 py-1.5 font-semibold hover:border-accent"
			onclick={randomise}
			{...helpAttrs(HELP.partRandom)}
		>
			<ShuffleIcon class="size-4" /> Randomise
		</button>
		<button
			type="button"
			class="flex-1 rounded bg-accent px-2 py-1.5 font-semibold text-bg hover:opacity-90"
			onclick={() => onuse(composeAvatar(selection))}
			{...helpAttrs(HELP.partUse)}
		>
			Use these
		</button>
	</div>
</section>
