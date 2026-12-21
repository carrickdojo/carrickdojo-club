<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The avatar parts panel for the pixel art tool: tabs (body, face, hat and so on), a grid of
	// choices in each, a body colour, Randomise, and "Use these". The parts and the way they are put
	// together are in `src/lib/pixel-parts.ts`. "Use these" hands the finished picture to the editor,
	// which draws it onto the picture so it can be undone.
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
		body: 'user',
		face: 'smile',
		hat: 'hard-hat',
		worn: 'glasses',
		held: 'wrench',
		belt: 'award',
		backdrop: 'image'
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
			<button
				type="button"
				role="tab"
				aria-selected={tab === item.id}
				aria-label={item.label}
				title={item.label}
				class="flex size-9 items-center justify-center rounded border {tab === item.id
					? 'border-primary bg-primary/20 text-primary'
					: 'border-muted-foreground/40 hover:border-primary'}"
				onclick={() => (tab = item.id)}
				{...helpAttrs(HELP.partTab)}
			>
				<SetIcon name={icons[item.id]} class="size-5" />
			</button>
		{/each}
	</div>

	<div class="flex items-center justify-between gap-2">
		<span class="text-sm font-semibold">{TABS.find((item) => item.id === tab)?.label}</span>
		<button
			type="button"
			class="flex items-center gap-1 rounded border px-2 py-1 text-sm {locked.includes(tab)
				? 'border-primary text-primary'
				: 'border-muted-foreground/40'}"
			aria-pressed={locked.includes(tab)}
			onclick={toggleLock}
			{...helpAttrs(HELP.partLock)}
		>
			{#if locked.includes(tab)}
				<SetIcon name="lock" class="size-4" /> Kept
			{:else}
				<SetIcon name="lock-open" class="size-4" /> Keep
			{/if}
		</button>
	</div>

	<div class="grid grid-cols-3 gap-1" role="group" aria-label="Choices">
		{#each CHOICES[tab] as choice (choice.id)}
			<button
				type="button"
				class="flex flex-col items-center gap-0.5 rounded border p-0.5 text-xs {selection[tab] ===
				choice.id
					? 'border-primary bg-primary/10'
					: 'border-muted-foreground/40 hover:border-primary'}"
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
						? 'border-primary'
						: 'border-muted-foreground/50'}"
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
			class="flex flex-1 items-center justify-center gap-1 rounded border border-muted-foreground/50 px-2 py-1.5 font-semibold hover:border-primary"
			onclick={randomise}
			{...helpAttrs(HELP.partRandom)}
		>
			<SetIcon name="shuffle" class="size-4" /> Randomise
		</button>
		<button
			type="button"
			class="flex-1 rounded bg-primary px-2 py-1.5 font-semibold text-primary-foreground hover:opacity-90"
			onclick={() => onuse(composeAvatar(selection))}
			{...helpAttrs(HELP.partUse)}
		>
			Use these
		</button>
	</div>
</section>
